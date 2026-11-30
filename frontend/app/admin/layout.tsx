'use client';

import React from 'react';
import AdminGuard from '@/components/AdminGuard';
import AdminSidebar from '@/components/AdminSidebar';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminGuard>
      <div className="admin-shell">
        <AdminSidebar />
        <section className="admin-content" aria-label="Admin workspace">
          {children}
        </section>
      </div>
    </AdminGuard>
  );
}
