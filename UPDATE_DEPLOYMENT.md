# Update
Build in the private workspace using scripts/build_public_demo.py, then scripts/enhance_static_demo.py and npm --prefix ../12345-static-build run build. Review the actual static output, copy only approved export files to this independent repository, rerun scripts/test_public_demo.py after deployment.

From this repository: git add .; git commit -m "Update reviewed static demo"; git push origin main.
GitHub Actions deploys static artifacts using GITHUB_TOKEN pages:write and id-token:write. No cross-repository token is configured. Never copy the private repository or its Git history.
