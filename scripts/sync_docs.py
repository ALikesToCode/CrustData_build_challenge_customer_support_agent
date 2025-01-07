import os
import glob
from dotenv import load_dotenv
from supabase import create_client, Client

# Load environment variables
load_dotenv()

# Initialize Supabase client
supabase: Client = create_client(
    os.getenv('NEXT_PUBLIC_SUPABASE_URL'),
    os.getenv('SUPABASE_SERVICE_ROLE_KEY')
)

def get_title_from_content(content: str, filename: str) -> str:
    """Extract title from markdown content or fallback to filename."""
    # Try to find first h1 heading
    lines = content.split('\n')
    for line in lines:
        if line.startswith('# '):
            return line[2:].strip()
    
    # Fallback to filename without extension
    return os.path.splitext(filename)[0].replace('_', ' ').title()

def sync_docs():
    try:
        print("Syncing docs from docs/ directory...")
        
        # Get all markdown files
        docs_dir = os.path.join(os.getcwd(), 'docs')
        md_files = glob.glob(os.path.join(docs_dir, '*.md'))
        
        # Get existing docs from Supabase
        response = supabase.table('docs').select('id, title').execute()
        existing_docs = {doc['title']: doc['id'] for doc in response.data}
        
        # Process each markdown file
        for order, file_path in enumerate(sorted(md_files)):
            filename = os.path.basename(file_path)
            
            # Read file content
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Extract title
            title = get_title_from_content(content, filename)
            
            # Prepare doc data
            doc_data = {
                'title': title,
                'content': content,
                'order': order
            }
            
            if title in existing_docs:
                # Update existing doc
                print(f"Updating doc: {title}")
                supabase.table('docs').update(doc_data).eq('id', existing_docs[title]).execute()
            else:
                # Create new doc
                print(f"Creating doc: {title}")
                supabase.table('docs').insert(doc_data).execute()
        
        print("Docs synced successfully!")
        
    except Exception as e:
        print(f"Error syncing docs: {str(e)}")
        raise

if __name__ == '__main__':
    sync_docs() 