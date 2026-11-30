import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Progress, Activity, readableDate } from '../components/ReportProgress';
import { ComplaintStatus, ComplaintStatusHistory } from '../types';
for (const status of ['SUBMITTED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'] as ComplaintStatus[]) {
 const html = renderToStaticMarkup(React.createElement(Progress, { status }));
 if (status === 'REJECTED' ? !html.includes('Report rejected') : !html.includes('aria-current="step"')) throw new Error(`Bad progress: ${status}`);
 console.log(`${status}: rendered`);
}
const history = [ { id:'old', newStatus:'SUBMITTED', changedAt:'2025-01-01T00:00:00Z' }, { id:'new', newStatus:'IN_PROGRESS', changedAt:'2025-01-02T00:00:00Z' } ] as ComplaintStatusHistory[];
const html = renderToStaticMarkup(React.createElement(Activity, {history}));
if (html.indexOf('Report marked in progress') > html.indexOf('Report submitted')) throw new Error('Activity not newest first');
if (!renderToStaticMarkup(React.createElement(Activity, {history:[]})).includes('No activity')) throw new Error('Empty activity');
if (readableDate(null) !== 'Date unavailable' || readableDate('invalid') !== 'Date unavailable') throw new Error('Missing date');
console.log('Activity order, empty history and missing date: passed');
