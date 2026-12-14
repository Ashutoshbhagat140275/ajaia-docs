"""Build the web app against the deployed stack and publish it to Amplify Hosting (manual deploy, no Git link needed).

Usage:  python scripts/deploy_web.py <amplify-app-id> [branch=main]
Needs: AWS CLI signed in, `sam deploy` done (reads HttpApiUrl / WebSocketUrl from the ajaia-docs stack).
"""
import json, os, subprocess, sys, time, urllib.request, zipfile

REGION = os.environ.get("AWS_REGION", "ap-south-1")
app_id = sys.argv[1]
branch = sys.argv[2] if len(sys.argv) > 2 else "main"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def aws(*args):
    out = subprocess.run(["aws", *args, "--region", REGION, "--output", "json"], check=True, capture_output=True, text=True, shell=os.name == "nt")
    return json.loads(out.stdout or "null")


outputs = {o["OutputKey"]: o["OutputValue"] for o in aws("cloudformation", "describe-stacks", "--stack-name", "ajaia-docs")["Stacks"][0]["Outputs"]}
env = {**os.environ, "VITE_API_URL": outputs["HttpApiUrl"], "VITE_WS_URL": outputs["WebSocketUrl"]}
print("API:", env["VITE_API_URL"], " WS:", env["VITE_WS_URL"])
subprocess.run("npm run build -w web", cwd=root, env=env, check=True, shell=True)

dist = os.path.join(root, "web", "dist")
zip_path = os.path.join(root, "web", "dist.zip")
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
    for r, _, files in os.walk(dist):
        for f in files:
            full = os.path.join(r, f)
            z.write(full, os.path.relpath(full, dist).replace(os.sep, "/"))  # web-style paths

dep = aws("amplify", "create-deployment", "--app-id", app_id, "--branch-name", branch)
with open(zip_path, "rb") as fh:
    req = urllib.request.Request(dep["zipUploadUrl"], data=fh.read(), method="PUT", headers={"Content-Type": "application/zip"})
    urllib.request.urlopen(req).read()
aws("amplify", "start-deployment", "--app-id", app_id, "--branch-name", branch, "--job-id", dep["jobId"])
for _ in range(60):
    status = aws("amplify", "get-job", "--app-id", app_id, "--branch-name", branch, "--job-id", dep["jobId"])["job"]["summary"]["status"]
    if status not in ("PENDING", "RUNNING"):
        break
    time.sleep(5)
os.remove(zip_path)
print(f"job {dep['jobId']}: {status} -> https://{branch}.{app_id}.amplifyapp.com")
sys.exit(0 if status == "SUCCEED" else 1)
