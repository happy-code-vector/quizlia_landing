// Server-only documents with an expiresAt date. Each new one removes a few
// that are past, so the collections do not grow without limit.
const BATCH = 5;

/** Never throws: a failed clean-up must not change a reply. */
export async function deleteExpired(db: any, collection: string): Promise<void> {
  try {
    const old = await db.collection(collection).where("expiresAt", "<", new Date()).limit(BATCH).get();
    await Promise.all(old.docs.map((d: any) => d.ref.delete()));
  } catch (err) {
    console.warn(`[expired] ${collection} clean-up failed:`, err);
  }
}
