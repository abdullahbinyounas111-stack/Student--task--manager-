# Student Task Manager

A 3-tier cloud native application: add, complete and delete study tasks.

| Tier | Technology | Folder |
|---|---|---|
| Frontend | React, served by Nginx | `frontend/` |
| Backend/API | Node.js, Express | `backend/` |
| Database | MongoDB (NoSQL) | `database/` |

Request flow: Browser → Nginx (frontend) → `/api` → Express (backend) → MongoDB

Run all commands from this folder. In the screenshots list, [n] matches the numbered boxes in `REPORT.docx`.

## Before you start
Install Docker Desktop (and start it), Git, kubectl, kind, Python 3 and Google Chrome.
Create free accounts on GitHub and Docker Hub.

## Section A: Docker Compose

    docker compose up -d --build
    docker compose ps

Open http://localhost:8080.

Screenshots: [1] `docker compose ps` showing 3 containers, [2] the app in the browser.

To prove data persists: add a task, run `docker compose down`, then `docker compose up -d`. The task is still there. (`down -v` deletes the data.)

## Section B: CI/CD with GitHub Actions
1. Docker Hub → Account settings → Personal access tokens → create a token with Read & Write access.
2. Create an empty GitHub repository.
3. In it: Settings → Secrets and variables → Actions → add `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN`.
4. Push this folder (add the secrets first):

        git init -b main
        git add .
        git commit -m "Student Task Manager"
        git remote add origin https://github.com/YOUR_NAME/YOUR_REPO.git
        git push -u origin main

5. Open the Actions tab and wait for all 4 stages to turn green.

The pipeline: Build → Automated tests → Docker build and push → Deploy to Kubernetes and run Selenium.
The deploy stage uses a temporary (staging) Kubernetes cluster inside the GitHub runner.
It runs on every push and pull request to `main`. Pull requests run only build and test, so take the screenshot from a push.

Screenshots: [3] pipeline run with all stages completed, [4] the three images on Docker Hub.

## Section C: Kubernetes on Docker
Do this after the pipeline has pushed your images. Stop Compose first: `docker compose down`.

1. In `k8s/database.yaml`, `k8s/backend.yaml` and `k8s/frontend.yaml`, replace `DOCKERHUB_USER` with your Docker Hub username.
2. Create the cluster and deploy:

        kind create cluster --name stm --config k8s/kind-config.yaml
        kubectl apply -f k8s/database.yaml -f k8s/backend.yaml -f k8s/frontend.yaml
        kubectl get pods --watch

3. When all pods are Running and ready (Ctrl+C to stop watching):

        kubectl get pods
        kubectl get svc
        kubectl logs deployment/backend

4. Find your computer's local IP (`ipconfig` on Windows, `ip addr` or `ifconfig` on Linux/macOS).
   Open `http://YOUR_LOCAL_IP:30080`, for example `http://192.168.1.10:30080`.
   `http://localhost:30080` also works. Other devices need the same network and your firewall must allow port 30080.

Screenshots: [5] `kubectl get pods`, [6] `kubectl get svc`, [7] the app at your local IP showing "Database: connected", [8] backend log saying "database connected".

## Section D: Selenium tests
With the app running (Kubernetes or Compose):

    pip install -r selenium/requirements.txt

Windows PowerShell:

    $env:APP_URL="http://localhost:30080"; $env:HEADLESS="0"; python -m pytest selenium -v

Linux/macOS:

    APP_URL=http://localhost:30080 HEADLESS=0 python3 -m pytest selenium -v

For Compose, use port 8080.

| Test | What it checks |
|---|---|
| `test_homepage_loads` | Page title and heading |
| `test_frontend_reaches_backend_and_database` | Status text and `/api/health` response |
| `test_empty_form_shows_error` | Form validation |
| `test_add_complete_and_delete_task` | Buttons, checkbox and data flow |

Screenshot: [9] the terminal showing 4 passed.

## API
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Backend and database status |
| GET | `/api/tasks` | List tasks |
| POST | `/api/tasks` | Add a task: `{"title": "..."}` |
| PATCH | `/api/tasks/:id` | Mark done: `{"done": true}` |
| DELETE | `/api/tasks/:id` | Delete a task |

## Clean up

    kind delete cluster --name stm
