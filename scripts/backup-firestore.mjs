import fs from "node:fs";
import path from "node:path";
import { getAdminFirestore, serializeFirestoreValue } from "./_shared.mjs";

async function exportCollection(db, name) {
  const snapshot = await db.collection(name).get();
  return snapshot.docs.map((doc) => {
    const data = serializeFirestoreValue(doc.data());
    return {
      ...data,
      firestoreId: doc.id,
      id: doc.id,
      ...(data.id !== undefined ? { embeddedId: data.id } : {}),
    };
  });
}

async function main() {
  const db = await getAdminFirestore();

  const rootCollections = await db.listCollections();
  const rootNames = rootCollections.map((c) => c.id);
  console.log("Discovered root Firestore collections:", rootNames.join(", ") || "(none)");

  const categoriesSnapshot = await db.collection("categories").get();
  const categories = [];
  const categoryOptions = [];

  for (const catDoc of categoriesSnapshot.docs) {
    const catData = serializeFirestoreValue(catDoc.data());
    categories.push({
      ...catData,
      firestoreId: catDoc.id,
      id: catDoc.id,
    });

    const optSnapshot = await db
      .collection("categories")
      .doc(catDoc.id)
      .collection("options")
      .get();

    for (const optDoc of optSnapshot.docs) {
      const optData = serializeFirestoreValue(optDoc.data());
      categoryOptions.push({
        ...optData,
        firestoreId: optDoc.id,
        id: optDoc.id,
        categoryId: catDoc.id,
      });
    }
  }

  const products = await exportCollection(db, "products");
  const deliveryFees = await exportCollection(db, "deliveryFees");
  const storesorders = await exportCollection(db, "storesorders");
  const bulkOrders = await exportCollection(db, "bulkOrders");
  const bulkordersLower = await exportCollection(db, "bulkorders");
  const inquiries = await exportCollection(db, "Inquiries");
  const contactMessages = await exportCollection(db, "contactMessages");
  const testimonials = await exportCollection(db, "testimonials");
  const faqs = await exportCollection(db, "faqs");
  const admins = await exportCollection(db, "admins");

  const storeInfoSnapshot = await db.collection("store_info").get();
  const storeInfo = {};
  for (const docSnap of storeInfoSnapshot.docs) {
    storeInfo[docSnap.id] = serializeFirestoreValue(docSnap.data());
  }

  const trustedSnapshot = await db
    .collection("store_info")
    .doc("adverts")
    .collection("trusted")
    .get();
  const trustedAdverts = trustedSnapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...serializeFirestoreValue(docSnap.data()),
  }));

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.resolve(process.cwd(), "backups", timestamp);
  fs.mkdirSync(backupDir, { recursive: true });

  const payload = {
    exportedAt: new Date().toISOString(),
    rootCollections: rootNames,
    counts: {
      categories: categories.length,
      categoryOptions: categoryOptions.length,
      products: products.length,
      deliveryFees: deliveryFees.length,
      storesorders: storesorders.length,
      bulkOrders: bulkOrders.length,
      bulkordersLower: bulkordersLower.length,
      Inquiries: inquiries.length,
      contactMessages: contactMessages.length,
      testimonials: testimonials.length,
      faqs: faqs.length,
      admins: admins.length,
      store_info_docs: Object.keys(storeInfo).length,
      trusted_adverts: trustedAdverts.length,
    },
    collections: {
      categories,
      categoryOptions,
      products,
      deliveryFees,
      storesorders,
      bulkOrders,
      bulkordersLower,
      Inquiries: inquiries,
      contactMessages,
      testimonials,
      faqs,
      admins,
      store_info: storeInfo,
      trusted_adverts: trustedAdverts,
    },
  };

  const backupFilePath = path.join(backupDir, "firestore-backup.json");
  fs.writeFileSync(backupFilePath, JSON.stringify(payload, null, 2), "utf8");

  // Verify the written backup is readable and valid JSON
  const parsedBack = JSON.parse(fs.readFileSync(backupFilePath, "utf8"));
  if (!parsedBack?.counts || parsedBack.counts.products !== products.length) {
    throw new Error("Backup verification read-back check failed.");
  }

  const manifestPath = path.resolve(process.cwd(), "backups", "latest.json");
  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        exportedAt: payload.exportedAt,
        backupFile: path.relative(process.cwd(), backupFilePath),
        counts: payload.counts,
      },
      null,
      2
    ),
    "utf8"
  );

  console.log("Backup written and verified at:", path.relative(process.cwd(), backupFilePath));
  console.table(payload.counts);
}

main().catch((error) => {
  console.error("Firestore backup failed:", error.message);
  process.exitCode = 1;
});
