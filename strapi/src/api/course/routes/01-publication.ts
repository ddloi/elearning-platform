export default { routes: [
  { method: 'POST', path: '/courses/:documentId/publish', handler: 'course.publish', config: { policies: ['global::server-access'] } },
  { method: 'POST', path: '/courses/:documentId/unpublish', handler: 'course.unpublish', config: { policies: ['global::server-access'] } },
] };
