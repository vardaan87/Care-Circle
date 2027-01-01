const backendOrigin = "http://localhost:3000";

const getCharityImageUrl = (imageUrl) =>
  imageUrl?.startsWith("/") ? `${backendOrigin}${imageUrl}` : imageUrl;

export default getCharityImageUrl;
