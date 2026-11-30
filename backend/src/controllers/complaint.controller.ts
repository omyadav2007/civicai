import { Request, Response, NextFunction } from 'express';
import { unlink } from 'node:fs/promises';
import { prisma } from '../config/prisma';
import { createComplaintSchema } from '../validators/complaint.validator';
import { ComplaintCategory, ComplaintStatus, Role } from '@prisma/client';
import { aiService } from '../services/ai.service';

export const createComplaint = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const validatedData = createComplaintSchema.parse(req.body);

    // Prepare files uploaded via multer
    const files = req.files as Express.Multer.File[] | undefined;
    const singleFile = req.file as Express.Multer.File | undefined;
    const uploadedFiles = files && files.length > 0 ? files : singleFile ? [singleFile] : [];

    let reportText = { title: validatedData.title.trim(), description: validatedData.description.trim() };
    if (validatedData.textLanguage === 'auto') {
      try {
        reportText = await aiService.translateReport(reportText.title, reportText.description);
      } catch {
        await Promise.allSettled(uploadedFiles.map(file => unlink(file.path)));
        res.status(503).json({
          success: false,
          message: 'English translation is temporarily unavailable. Retry, or provide English text and mark it as already in English.',
        });
        return;
      }
    }

    // Prepare candidate complaints for duplicate detection
    const candidates = await prisma.complaint.findMany({
      take: 30,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        latitude: true,
        longitude: true,
        status: true,
        createdAt: true,
      },
    });

    const candidateItems = candidates.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      category: c.category,
      latitude: c.latitude ? Number(c.latitude) : null,
      longitude: c.longitude ? Number(c.longitude) : null,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
    }));

    const firstImage = uploadedFiles[0];
    const imagePath = firstImage ? `/uploads/${firstImage.filename}` : undefined;

    let aiResult;
    try {
      aiResult = await aiService.runFullAnalysis({
        ...reportText,
        category: validatedData.category,
        latitude: validatedData.latitude,
        longitude: validatedData.longitude,
        imagePath,
        imageMime: firstImage?.mimetype,
      }, candidateItems);
    } catch (error) {
      await Promise.allSettled(uploadedFiles.map(file => unlink(file.path)));
      throw error;
    }

    const finalComplaint = await prisma.complaint.create({
      data: {
        ...reportText,
        address: validatedData.address.trim(),
        latitude: validatedData.latitude,
        longitude: validatedData.longitude,
        citizenId: req.user.id,
        status: ComplaintStatus.SUBMITTED,
        category: aiResult.predictedCategory,
        department: aiResult.assignedDepartment,
        assignmentMethod: aiResult.assignmentMethod,
        assignmentReason: aiResult.assignmentReason,
        assignedAt: new Date(),
        requiresHumanReview: aiResult.requiresHumanReview,
        priority: aiResult.calculatedPriority,
        severity: aiResult.estimatedSeverity,
        images: { create: uploadedFiles.map(file => ({
          imageUrl: `/uploads/${file.filename}`,
          imageType: file.mimetype,
        })) },
        statusHistory: { create: { newStatus: ComplaintStatus.SUBMITTED } },
        aiAnalysis: {
          create: {
            predictedCategory: aiResult.predictedCategory,
            categoryConfidence: aiResult.categoryConfidence,
            categoryExplanation: aiResult.categoryExplanation,
            estimatedSeverity: aiResult.estimatedSeverity,
            severityScore: aiResult.severityScore,
            severityExplanation: aiResult.severityExplanation,
            priorityScore: aiResult.priorityScore,
            calculatedPriority: aiResult.calculatedPriority,
            priorityExplanation: aiResult.priorityExplanation,
            duplicateCandidateIds: aiResult.duplicateCandidateIds,
            duplicateDetails: aiResult.duplicateDetails,
            modelMetadata: aiResult.modelMetadata,
            provider: aiResult.provider,
            modelName: aiResult.modelName,
            visualDescription: aiResult.visualDescription,
            visualEvidence: aiResult.visualEvidence,
            processingStatus: aiResult.processingStatus,
            requiresHumanReview: aiResult.requiresHumanReview,
            uncertaintyReason: aiResult.uncertaintyReason,
          },
        },
      },
      include: { images: true, statusHistory: true, aiAnalysis: true },
    });

    res.status(201).json({
      success: true,
      message: 'Complaint submitted and automatically assigned successfully.',
      data: {
        complaint: finalComplaint,
        aiAnalysis: aiResult,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getComplaints = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status, category, search, page = '1', limit = '10' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const take = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 10));
    const skip = (pageNum - 1) * take;

    const where: any = {};

    if (status && Object.values(ComplaintStatus).includes(status as ComplaintStatus)) {
      where.status = status as ComplaintStatus;
    }

    if (category && Object.values(ComplaintCategory).includes(category as ComplaintCategory)) {
      where.category = category as ComplaintCategory;
    }

    if (search && typeof search === 'string' && search.trim() !== '') {
      where.OR = [
        { title: { contains: search.trim(), mode: 'insensitive' } },
        { description: { contains: search.trim(), mode: 'insensitive' } },
        { address: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    const [total, complaints] = await Promise.all([
      prisma.complaint.count({ where }),
      prisma.complaint.findMany({
        where,
        include: {
          images: true,
          citizen: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        complaints,
        pagination: {
          total,
          page: pageNum,
          limit: take,
          totalPages: Math.ceil(total / take),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyComplaints = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { status, category, search, page = '1', limit = '10' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const take = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 10));
    const skip = (pageNum - 1) * take;

    const where: any = {
      citizenId: req.user.id,
    };

    if (status && Object.values(ComplaintStatus).includes(status as ComplaintStatus)) {
      where.status = status as ComplaintStatus;
    }

    if (category && Object.values(ComplaintCategory).includes(category as ComplaintCategory)) {
      where.category = category as ComplaintCategory;
    }

    if (search && typeof search === 'string' && search.trim() !== '') {
      where.OR = [
        { title: { contains: search.trim(), mode: 'insensitive' } },
        { description: { contains: search.trim(), mode: 'insensitive' } },
        { address: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    const [total, complaints, countsByStatus] = await Promise.all([
      prisma.complaint.count({ where }),
      prisma.complaint.findMany({
        where,
        include: {
          images: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.complaint.groupBy({
        by: ['status'],
        where: { citizenId: req.user.id },
        _count: { status: true },
      }),
    ]);

    // Build summary counts for citizen dashboard
    const stats = {
      total: 0,
      submitted: 0,
      inProgress: 0,
      resolved: 0,
      rejected: 0,
    };

    countsByStatus.forEach((item) => {
      const count = item._count.status;
      stats.total += count;
      if (item.status === ComplaintStatus.SUBMITTED) stats.submitted = count;
      if (item.status === ComplaintStatus.IN_PROGRESS) stats.inProgress = count;
      if (item.status === ComplaintStatus.RESOLVED) stats.resolved = count;
      if (item.status === ComplaintStatus.REJECTED) stats.rejected = count;
    });

    res.status(200).json({
      success: true,
      data: {
        complaints,
        stats,
        pagination: {
          total,
          page: pageNum,
          limit: take,
          totalPages: Math.ceil(total / take),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getComplaintById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        images: true,
        aiAnalysis: true,
        statusHistory: {
          orderBy: { changedAt: 'asc' },
        },
        citizen: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!complaint) {
      res.status(404).json({
        success: false,
        message: 'Complaint not found.',
      });
      return;
    }

    // Ownership check: If authenticated user is a CITIZEN, they can only view their own complaint
    // Note: If unauthenticated, return 401. If citizen but not owner, return 403.
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    if (req.user.role === Role.CITIZEN && complaint.citizenId !== req.user.id) {
      res.status(403).json({
        success: false,
        message: 'Access denied: You do not have permission to view this complaint.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: { complaint },
    });
  } catch (error) {
    next(error);
  }
};

export const getComplaintHistory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    const complaint = await prisma.complaint.findUnique({
      where: { id },
      select: { citizenId: true },
    });

    if (!complaint) {
      res.status(404).json({
        success: false,
        message: 'Complaint not found.',
      });
      return;
    }

    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    if (req.user.role === Role.CITIZEN && complaint.citizenId !== req.user.id) {
      res.status(403).json({
        success: false,
        message: 'Access denied: You do not have permission to view this history.',
      });
      return;
    }

    const history = await prisma.complaintStatusHistory.findMany({
      where: { complaintId: id },
      orderBy: { changedAt: 'asc' },
    });

    res.status(200).json({
      success: true,
      data: { history },
    });
  } catch (error) {
    next(error);
  }
};
