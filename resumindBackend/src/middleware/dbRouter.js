const { detectClientPlatform, dbContext } = require('../config/dbContext');

function dbRouterMiddleware(req, res, next) {
  const route = detectClientPlatform(req);
  req.dbRoute = route;
  dbContext.run(route, () => next());
}

module.exports = { dbRouterMiddleware };
