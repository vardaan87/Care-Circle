import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

const imageUrlExpirationSeconds = 60 * 60;
const extensionsByContentType = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

let s3Client;

const getBucket = () => {
  const bucket = process.env.AWS_S3_BUCKET?.trim();
  if (!bucket) {
    throw new Error("AWS_S3_BUCKET is not configured.");
  }
  return bucket;
};

const getS3Client = () => {
  if (!s3Client) {
    const region = process.env.AWS_REGION?.trim();
    if (!region) {
      throw new Error("AWS_REGION is not configured.");
    }
    s3Client = new S3Client({ region, maxAttempts: 4 });
  }
  return s3Client;
};

const uploadCharityImage = async (file) => {
  const extension = extensionsByContentType.get(file.mimetype);
  if (!extension || !Buffer.isBuffer(file.buffer)) {
    throw new Error("The charity image could not be processed.");
  }

  const key = `charities/${randomUUID()}${extension}`;
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: key,
      Body: file.buffer,
      ContentLength: file.size,
      ContentType: file.mimetype,
      ContentDisposition: "inline",
    }),
  );
  return key;
};

const deleteCharityImage = async (key) => {
  if (typeof key !== "string" || !key.startsWith("charities/")) {
    throw new Error("Invalid charity image key.");
  }

  await getS3Client().send(
    new DeleteObjectCommand({ Bucket: getBucket(), Key: key }),
  );
};

const getCharityImageUrl = async (imagePath) => {
  if (!imagePath) {
    return null;
  }

  if (imagePath.startsWith("/uploads/")) {
    return imagePath;
  }

  if (!imagePath.startsWith("charities/")) {
    throw new Error("Stored charity image key is invalid.");
  }

  return getSignedUrl(
    getS3Client(),
    new GetObjectCommand({
      Bucket: getBucket(),
      Key: imagePath,
      ResponseContentDisposition: "inline",
    }),
    { expiresIn: imageUrlExpirationSeconds },
  );
};

const serializeCharity = async (record) => {
  const { imagePath, ...charity } = record.toJSON();
  return {
    ...charity,
    imageUrl: await getCharityImageUrl(imagePath),
  };
};

const getCharityStorageErrorMessage = (error) => {
  const code = error.name || error.Code;
  const details = `${code || ""} ${error.message || ""}`;

  if (
    /AWS_S3_BUCKET is not configured|AWS_REGION is not configured/.test(details)
  ) {
    return "S3 image storage is not configured. Set AWS_S3_BUCKET and AWS_REGION on the backend.";
  }
  if (
    /PermanentRedirect|AuthorizationHeaderMalformed|Region not accepted/.test(
      details,
    )
  ) {
    return "S3 region mismatch. Set AWS_REGION to the exact region code for your bucket.";
  }
  if (code === "NoSuchBucket") {
    return "The configured S3 bucket was not found. Check AWS_S3_BUCKET.";
  }
  if (
    code === "AccessDenied" ||
    error.$metadata?.httpStatusCode === 403
  ) {
    return "S3 denied the image operation. Check the IAM permissions for the charities/* object prefix.";
  }
  if (
    code === "InvalidAccessKeyId" ||
    code === "SignatureDoesNotMatch" ||
    code === "CredentialsProviderError"
  ) {
    return "AWS credentials were rejected. Check the backend AWS credentials.";
  }
  if (/Timeout|Networking|ECONNRESET|ETIMEDOUT/.test(details)) {
    return "The connection to S3 failed temporarily. Please retry.";
  }
  return "S3 could not process this charity image. Check the backend logs and bucket configuration.";
};

export {
  deleteCharityImage,
  getCharityStorageErrorMessage,
  serializeCharity,
  uploadCharityImage,
};
