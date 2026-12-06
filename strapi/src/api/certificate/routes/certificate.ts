import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::certificate.certificate', {
  config: {
    find: { policies: ['global::server-access'] }
,    findOne: { policies: ['global::server-access'] }
,    create: { policies: ['global::server-access'] }
,    update: { policies: ['global::server-access'] }
,    delete: { policies: ['global::server-access'] }
  }
});
