"""
MongoDB Database Connection - macOS Optimized
Handles all database operations for healthcare chatbot
"""

from pymongo import MongoClient
from pymongo.server_api import ServerApi
from backend.logger import get_logger
import os

# SSL support for macOS
try:
    import certifi

    HAS_CERTIFI = True
except ImportError:
    HAS_CERTIFI = False

logger = get_logger("Database")


class Database:
    """MongoDB Database Manager"""

    _client = None
    _db = None
    _db_name = None

    @classmethod
    def connect(cls):
        """Connect to MongoDB Atlas"""
        if cls._client is not None:
            logger.debug("Database already connected")
            return

        try:
            # Get configuration
            mongo_uri = os.getenv("MONGO_URI")
            cls._db_name = os.getenv("MONGO_DB_NAME", "healthcare_chatbot")

            if not mongo_uri:
                raise ValueError("❌ MONGO_URI not found in environment variables")

            logger.info(f"Connecting to MongoDB Atlas...")
            logger.info(f"Database: {cls._db_name}")

            # Connection options for macOS
            connection_options = {
                "server_api": ServerApi('1'),
                "serverSelectionTimeoutMS": 10000,
                "connectTimeoutMS": 10000,
                "socketTimeoutMS": 10000,
                "retryWrites": True,
                "w": "majority",
                "maxPoolSize": 50,
                "minPoolSize": 10
            }

            # Add SSL certificate (critical for macOS)
            if HAS_CERTIFI:
                connection_options["tlsCAFile"] = certifi.where()
                logger.info(f"✅ Using SSL certificates: {certifi.where()}")
            else:
                logger.warning("⚠️ certifi not installed - run: pip install certifi")

            # Create client
            cls._client = MongoClient(mongo_uri, **connection_options)
            cls._db = cls._client[cls._db_name]

            # Test connection
            cls._client.admin.command('ping')
            logger.info("✅ MongoDB Atlas connection successful")

            # Initialize collections
            cls._initialize_collections()

            # Show existing collections
            collections = cls._db.list_collection_names()
            logger.info(f"✅ Available collections: {collections if collections else 'None (new DB)'}")

        except Exception as e:
            logger.error(f"❌ MongoDB connection failed: {e}")
            cls._client = None
            cls._db = None

            # Error guidance
            if "SSL" in str(e) or "TLS" in str(e):
                logger.error("💡 SSL Error - Install certifi:")
                logger.error("   pip install certifi 'pymongo[srv]'")
            elif "authentication failed" in str(e).lower():
                logger.error("💡 Authentication Error - Check MONGO_URI in .env")

            raise

    @classmethod
    def _initialize_collections(cls):
        """Create indexes for collections"""
        try:
            db = cls._db

            # Users collection - unique email and username
            db["users"].create_index("email", unique=True)
            db["users"].create_index("username", unique=True)
            logger.debug("✅ Users collection indexed")

            # Chat sessions - compound index
            db["chat_sessions"].create_index([("user_id", 1), ("session_id", 1)], unique=True)
            db["chat_sessions"].create_index("user_id")
            db["chat_sessions"].create_index("created_at")
            logger.debug("✅ Chat sessions collection indexed")

            # Health profiles - unique user_id
            db["health_profiles"].create_index("user_id", unique=True)
            logger.debug("✅ Health profiles collection indexed")

            # Documents - user index
            db["documents"].create_index("user_id")
            db["documents"].create_index("uploaded_at")
            logger.debug("✅ Documents collection indexed")

        except Exception as e:
            logger.warning(f"⚠️ Index creation warning (safe to ignore): {e}")

    @classmethod
    def get_db(cls):
        """Get database instance, connecting if needed"""
        if cls._db is None:
            logger.info("Database not connected, connecting now...")
            cls.connect()
        return cls._db

    @classmethod
    def get_collection(cls, collection_name: str):
        """Get a specific collection"""
        db = cls.get_db()
        return db[collection_name]

    @classmethod
    def close(cls):
        """Close database connection"""
        if cls._client:
            cls._client.close()
            cls._client = None
            cls._db = None
            logger.info("MongoDB connection closed")

    @classmethod
    def is_connected(cls):
        """Check if database is connected"""
        try:
            if cls._client and cls._db:
                cls._client.admin.command('ping')
                return True
        except:
            pass
        return False

    @classmethod
    def get_stats(cls):
        """Get database statistics"""
        try:
            db = cls.get_db()
            stats = {
                "database": cls._db_name,
                "collections": db.list_collection_names(),
                "users_count": db["users"].count_documents({}),
                "sessions_count": db["chat_sessions"].count_documents({}),
                "documents_count": db["documents"].count_documents({})
            }
            return stats
        except Exception as e:
            logger.error(f"Error getting stats: {e}")
            return None

    @classmethod
    def test_connection(cls):
        """Test database with sample operations"""
        try:
            logger.info("🧪 Testing database connection...")

            db = cls.get_db()

            # Test 1: Ping
            cls._client.admin.command('ping')
            logger.info("✅ Test 1: Ping successful")

            # Test 2: List collections
            collections = db.list_collection_names()
            logger.info(f"✅ Test 2: Collections listed: {collections}")

            # Test 3: Write test
            test_coll = db["_test"]
            result = test_coll.insert_one({"test": "data", "timestamp": "now"})
            logger.info(f"✅ Test 3: Write successful - ID: {result.inserted_id}")

            # Test 4: Read test
            doc = test_coll.find_one({"_id": result.inserted_id})
            logger.info(f"✅ Test 4: Read successful - Data: {doc['test']}")

            # Test 5: Delete test
            test_coll.delete_one({"_id": result.inserted_id})
            logger.info(f"✅ Test 5: Delete successful")

            # Test 6: Get stats
            stats = cls.get_stats()
            logger.info(f"✅ Test 6: Stats retrieved:")
            logger.info(f"   Database: {stats['database']}")
            logger.info(f"   Users: {stats['users_count']}")
            logger.info(f"   Sessions: {stats['sessions_count']}")
            logger.info(f"   Documents: {stats['documents_count']}")

            logger.info("✅ All database tests passed!")
            return True

        except Exception as e:
            logger.error(f"❌ Database test failed: {e}")
            import traceback
            traceback.print_exc()
            return False


# Auto-connect on import (optional)
if __name__ != "__main__":
    try:
        # Only auto-connect if environment variables are loaded
        if os.getenv("MONGO_URI"):
            logger.info("Auto-connecting to database...")
            Database.connect()
    except:
        logger.warning("Could not auto-connect to database")