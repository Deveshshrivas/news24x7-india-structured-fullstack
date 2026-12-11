import { MongoClient } from 'mongodb';
async function check() {

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set MONGODB_URI before running this script");
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db('news24x7');
  
  const notifs = await db.collection('notifications').find({ message: /Ad removed/ }).sort({ created_at: -1 }).limit(5).toArray();
  console.log("\nRecent Ad deletions:");
  notifs.forEach(n => console.log(n.created_at, n.message));
  
  await client.close();
  process.exit(0);
}
check();
