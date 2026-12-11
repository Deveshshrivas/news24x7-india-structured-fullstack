import {MongoClient} from 'mongodb';
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('Set MONGODB_URI before running this script');

const client = new MongoClient(uri);
try {
  const db = client.db('news24x7');
  console.log('Count:', await db.collection('articles').countDocuments());
} finally {
  await client.close();
}
