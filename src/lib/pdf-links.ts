export const PDF_LINKS = {
  report: (reportId: string) => `/api/reports/${reportId}/pdf`,
  template: (courseId: string) => `/api/courses/${courseId}/pdf/plantilla`,
  scan: (reportId: string) => `/api/reports/${reportId}/scan`,
} as const;
