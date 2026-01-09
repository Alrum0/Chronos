import mongoose from "mongoose";

beforeAll(async () => {
  const workerId = process.env.JEST_WORKER_ID || "1";
  let uri = process.env.MONGO_URL;

  const dbName = `test_worker_${workerId}`;

  if (uri.endsWith("/")) {
    uri = `${uri}${dbName}`;
  } else if (uri.includes("?")) {
    uri = uri.replace(/\/([^/?]*)(\?)/, `/${dbName}?`);
  } else {
    uri = uri.replace(/\/([^/]*)$/, `/${dbName}`);
  }

  await mongoose.connect(uri, {
    useUnifiedTopology: true,
  });
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(
    Object.keys(collections).map((key) => collections[key].deleteMany({}))
  );
});

afterAll(async () => {
  await mongoose.disconnect();
});
