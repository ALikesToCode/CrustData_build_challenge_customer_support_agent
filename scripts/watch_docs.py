import os
import time
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
from sync_docs import sync_docs

class DocsHandler(FileSystemEventHandler):
    def __init__(self):
        self.last_sync = 0
        self.debounce_seconds = 2  # Wait 2 seconds after last change before syncing
        self.is_syncing = False  # Flag to prevent recursive syncs

    def on_any_event(self, event):
        # Skip if we're currently syncing
        if self.is_syncing:
            return

        # Skip directories and non-markdown files
        if event.is_directory or not event.src_path.endswith('.md'):
            return

        # Skip temporary files and backup files
        filename = os.path.basename(event.src_path)
        if filename.startswith('.') or filename.startswith('~') or filename.endswith('.swp'):
            return

        # Debounce multiple events
        current_time = time.time()
        if current_time - self.last_sync >= self.debounce_seconds:
            self.last_sync = current_time
            print(f"\nDetected change in {event.src_path}")
            try:
                # Set syncing flag
                self.is_syncing = True
                sync_docs()
            except Exception as e:
                print(f"Error during sync: {str(e)}")
            finally:
                # Clear syncing flag
                self.is_syncing = False

def watch_docs():
    # Path to watch
    docs_dir = os.path.join(os.getcwd(), 'docs')
    
    # Create an observer and handler
    observer = Observer()
    handler = DocsHandler()
    
    # Schedule the observer
    observer.schedule(handler, docs_dir, recursive=False)
    
    # Start watching
    print(f"Starting to watch {docs_dir} for changes...")
    observer.start()
    
    try:
        # Run initial sync
        handler.is_syncing = True  # Prevent triggering on initial sync
        sync_docs()
        handler.is_syncing = False
        
        # Keep the script running
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        observer.stop()
        print("\nStopped watching docs directory")
    
    observer.join()

if __name__ == "__main__":
    watch_docs() 