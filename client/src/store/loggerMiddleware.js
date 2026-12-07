/** Custom Redux middleware: logs every action and the resulting state (dev only). */
const loggerMiddleware = (store) => (next) => (action) => {
  const result = next(action);
  console.log(`[redux] ${action.type}`, { payload: action.payload, nextState: store.getState() });
  return result;
};

export default loggerMiddleware;
