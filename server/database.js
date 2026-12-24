import mongoose from 'mongoose'

export function getMongoConnectionOptions(uri, configuredDatabase) {
  const databaseInUri = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?#]+)/i)
  const uriDatabase = databaseInUri ? decodeURIComponent(databaseInUri[1]) : ''

  return {
    dbName: uriDatabase || configuredDatabase || 'student_portal',
  }
}

export function connectToDatabase() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI is required.')

  return mongoose.connect(uri, getMongoConnectionOptions(uri, process.env.MONGODB_DATABASE))
}
