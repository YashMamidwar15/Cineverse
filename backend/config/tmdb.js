const PLACEHOLDER_PREFIX = "your_tmdb_";

function cleanCredential(value) {
  if (!value || typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase().startsWith(PLACEHOLDER_PREFIX)) {
    return "";
  }
  return trimmed;
}

function getTmdbConfig() {
  const readAccessToken = cleanCredential(process.env.TMDB_READ_ACCESS_TOKEN);
  const apiKey = cleanCredential(process.env.TMDB_API_KEY);
  const baseUrl = (process.env.TMDB_BASE_URL || "https://api.themoviedb.org/3").replace(/\/+$/, "");
  const imageBaseUrl = (process.env.TMDB_IMAGE_BASE_URL || "https://image.tmdb.org/t/p").replace(/\/+$/, "");

  return {
    readAccessToken,
    apiKey,
    baseUrl,
    imageBaseUrl,
    isConfigured: Boolean(readAccessToken || apiKey)
  };
}

function buildImageUrl(filePath, size = "w500") {
  if (!filePath) return null;
  if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
    return filePath;
  }
  const { imageBaseUrl } = getTmdbConfig();
  return `${imageBaseUrl}/${size}${filePath.startsWith("/") ? filePath : `/${filePath}`}`;
}

module.exports = {
  getTmdbConfig,
  buildImageUrl
};
