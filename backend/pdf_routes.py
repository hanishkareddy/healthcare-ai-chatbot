"""
RAG System - User-Specific, Working Version
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File


from sentence_transformers import SentenceTransformer
import faiss
import numpy as np
import pickle
import os
from typing import List, Dict
from groq import Groq

from backend.logger import get_logger

router = APIRouter(prefix="/api/pdf", tags=["pdf"])
logger = get_logger("RAG")

_user_rag_systems: Dict[str, 'UserRAGSystem'] = {}


class UserRAGSystem:
    """User-Specific RAG System"""

    def __init__(self, user_id: str):
        self.user_id = user_id
        logger.info(f"🤖 Initializing RAG for user: {user_id}")

        # Embedding model
        self.model_name = "all-MiniLM-L6-v2"
        self.embedding_model = SentenceTransformer(self.model_name)
        logger.info(f"✅ Loaded embedding model: {self.model_name}")

        # Groq LLM
        self.groq_api_key = os.getenv("GROQ_API_KEY")
        if not self.groq_api_key:
            logger.error("❌ GROQ_API_KEY not found!")
            self.llm_client = None
        else:
            self.llm_client = Groq(api_key=self.groq_api_key)
            logger.info(f"✅ Groq client initialized")

        # Vector store
        self.chunks = []
        self.index = None
        self.dimension = 384

        # User-specific storage
        user_vector_dir = f"backend/vector_store/{user_id}"
        os.makedirs(user_vector_dir, exist_ok=True)

        self.chunks_file = f"{user_vector_dir}/chunks.pkl"
        self.index_file = f"{user_vector_dir}/faiss.index"

        self._load_vector_store()

        logger.info(f"✅ RAG ready for user {user_id} - {len(self.chunks)} chunks loaded")

    def _load_vector_store(self):
        """Load user's vector store"""
        try:
            if os.path.exists(self.chunks_file) and os.path.exists(self.index_file):
                with open(self.chunks_file, 'rb') as f:
                    self.chunks = pickle.load(f)
                self.index = faiss.read_index(self.index_file)
                logger.info(f"✅ Loaded {len(self.chunks)} chunks")
            else:
                self.index = faiss.IndexFlatL2(self.dimension)
                logger.info("Created new empty vector store")
        except Exception as e:
            logger.error(f"Error loading: {e}")
            self.index = faiss.IndexFlatL2(self.dimension)
            self.chunks = []

    def _save_vector_store(self):
        """Save user's vector store"""
        try:
            with open(self.chunks_file, 'wb') as f:
                pickle.dump(self.chunks, f)
            faiss.write_index(self.index, self.index_file)
            logger.info(f"✅ Saved {len(self.chunks)} chunks")
        except Exception as e:
            logger.error(f"Error saving: {e}")

    def add_document(self, file_path: str):
        """Add PDF to user's RAG"""
        try:
            logger.info(f"📄 Processing: {file_path}")

            from PyPDF2 import PdfReader

            reader = PdfReader(file_path)
            text = ""

            for page in reader.pages:
                text += page.extract_text() + "\n"

            logger.info(f"✅ Extracted {len(text)} characters")

            # Chunk text
            chunks = self._chunk_text(text, chunk_size=500)
            logger.info(f"✅ Created {len(chunks)} chunks")

            # Generate embeddings
            embeddings = self.embedding_model.encode(chunks)
            embeddings = np.array(embeddings).astype('float32')

            # Add to FAISS
            self.index.add(embeddings)
            self.chunks.extend(chunks)

            self._save_vector_store()

            logger.info(f"✅ Added {len(chunks)} chunks to RAG")

        except Exception as e:
            logger.error(f"Error adding document: {e}", exc_info=True)
            raise

    def _chunk_text(self, text: str, chunk_size: int = 500) -> List[str]:
        """Split text into chunks"""
        words = text.split()
        chunks = []
        for i in range(0, len(words), chunk_size):
            chunk = ' '.join(words[i:i + chunk_size])
            if chunk.strip():
                chunks.append(chunk)
        return chunks

    def query(self, question: str, k: int = 3) -> str:
        """Query with user's documents"""
        try:
            logger.info(f"💬 Query: {question[:100]}...")

            if not self.llm_client:
                return "AI service not available. Check GROQ_API_KEY."

            # If no documents, use general LLM
            if len(self.chunks) == 0:
                logger.info("No documents - using general LLM")
                return self._generate_without_context(question)

            # Search user's documents
            context = self._search(question, k)

            if not context:
                logger.info("No relevant context - using general LLM")
                return self._generate_without_context(question)

            # Generate with context
            return self._generate_with_context(question, context)

        except Exception as e:
            logger.error(f"Query error: {e}", exc_info=True)
            return f"Error: {str(e)}"

    def _search(self, query: str, k: int = 3) -> str:
        """Search user's documents"""
        try:
            query_embedding = self.embedding_model.encode([query])
            query_embedding = np.array(query_embedding).astype('float32')

            k = min(k, len(self.chunks))
            if k == 0:
                return ""

            distances, indices = self.index.search(query_embedding, k)

            relevant_chunks = [self.chunks[i] for i in indices[0]]
            context = "\n\n".join(relevant_chunks)

            logger.info(f"✅ Found {len(relevant_chunks)} relevant chunks")
            return context

        except Exception as e:
            logger.error(f"Search error: {e}")
            return ""

    def _generate_with_context(self, question: str, context: str) -> str:
        """Generate response using user's documents"""
        try:
            prompt = f"""You are a healthcare assistant. Answer using the information from the user's uploaded documents.

User's Documents:
{context}

Question: {question}

Answer based on the documents above:"""

            logger.info("🤖 Calling Groq with user's document context...")

            response = self.llm_client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {"role": "system",
                     "content": "You are a healthcare assistant. Answer based on the provided document context."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=1024
            )

            result = response.choices[0].message.content
            logger.info(f"✅ Response: {result[:100]}...")
            return result

        except Exception as e:
            logger.error(f"LLM error: {e}")
            return f"Error generating response: {str(e)}"

    def _generate_without_context(self, question: str) -> str:
        """Generate general response"""
        try:
            logger.info("🤖 Calling Groq without context...")

            response = self.llm_client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {"role": "system", "content": "You are a helpful healthcare assistant."},
                    {"role": "user", "content": question}
                ],
                temperature=0.7,
                max_tokens=1024
            )

            result = response.choices[0].message.content
            logger.info(f"✅ Response: {result[:100]}...")
            return result

        except Exception as e:
            logger.error(f"LLM error: {e}")
            return f"Error: {str(e)}"


def get_user_rag_system(user_id: str) -> UserRAGSystem:
    """Get or create RAG for user"""
    global _user_rag_systems

    if user_id not in _user_rag_systems:
        logger.info(f"Creating new RAG system for user: {user_id}")
        _user_rag_systems[user_id] = UserRAGSystem(user_id)
    else:
        logger.info(f"Using existing RAG system for user: {user_id}")

    return _user_rag_systems[user_id]


# Legacy global system
class RAGSystem(UserRAGSystem):
    def __init__(self):
        super().__init__(user_id="global")


rag_system = RAGSystem()