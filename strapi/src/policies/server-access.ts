/** CMS content is accessed through the authorized Next.js server boundary. */
export default (ctx: { state?: { auth?: { strategy?: { name?: string } } } }) => {
  return ctx.state?.auth?.strategy?.name === 'content-api-token';
};
