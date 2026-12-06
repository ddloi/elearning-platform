import { factories } from '@strapi/strapi';
export default factories.createCoreController('api::course.course', ({ strapi }) => ({
  async publish(ctx) {
    const result = await strapi.documents('api::course.course').publish({ documentId: ctx.params.documentId });
    ctx.body = { data: result };
  },
  async unpublish(ctx) {
    const result = await strapi.documents('api::course.course').unpublish({ documentId: ctx.params.documentId });
    ctx.body = { data: result };
  },
}));
