# Add Git to PATH for this process session
$env:PATH += ";C:\Program Files\Git\cmd"

# Initialize local git repository
git init

# Configure local repository credentials
git config user.name "viniciusmz"
git config user.email "viniciusmz@users.noreply.github.com"

# Stage and commit files
git add .
git commit -m "Initial commit of City Info PWA"

# Create repository on GitHub and push the code
gh repo create city-info-pwa --public --source=. --remote=origin --push
