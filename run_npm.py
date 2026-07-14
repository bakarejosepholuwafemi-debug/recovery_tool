import subprocess
import os

def run():
    print("Starting npm install process...")
    os.chdir(r"C:\Users\bakar\Desktop\WEB PROJECTS\recovery_tool\frontend")
    
    with open("npm_install.log", "w") as log_file:
        log_file.write("Starting npm install process...\n")
        log_file.flush()
        
        # Redirect stdout and stderr directly to the log file to avoid deadlocks
        process = subprocess.Popen(
            ["npm", "install", "--no-audit", "--no-fund", "lucide-react"],
            stdout=log_file,
            stderr=subprocess.STDOUT,
            shell=True
        )
        
        print("Waiting for npm install to finish...")
        process.wait()
        
        log_file.write(f"\nProcess finished with code {process.returncode}\n")
        print("Finished with code:", process.returncode)

if __name__ == "__main__":
    run()
