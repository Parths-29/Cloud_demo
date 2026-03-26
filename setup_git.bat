@echo off
git init
git config user.email "parthsonu.com@gmail.com"
git config user.name "Parth"
git add .
git commit -m "Initial commit of CloudDeck"
git branch -M main
git remote add origin https://github.com/Parths-29/Cloud_demo.git
git status
