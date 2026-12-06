import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::question-option.question-option', {
  config: {
    find: { policies: ['global::server-access'] }
,    findOne: { policies: ['global::server-access'] }
,    create: { policies: ['global::server-access'] }
,    update: { policies: ['global::server-access'] }
,    delete: { policies: ['global::server-access'] }
  }
});
