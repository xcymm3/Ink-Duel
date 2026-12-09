module.exports = ({config}) => {
  const baseUrl=process.env.INK_DUEL_BASE_PATH;
  if (!baseUrl) return config;
  return {...config, experiments:{...config.experiments,baseUrl}};
};
