export async function cleanExpiredPhotos({ list, remove }) {
  const paths = await list();
  let failed = 0;

  for (const path of paths) {
    try {
      await remove(path);
    } catch {
      failed++;
    }
  }

  return { attempted: paths.length, failed };
}
