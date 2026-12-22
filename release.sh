# usage: release.sh "message"  - commits source to main, built site to gh-pages, copies deliverables
G="git -c user.name=S1xinch -c user.email=157499801+S1xinch@users.noreply.github.com"
T="

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01CwY9SHeV88Z57mHJyiDJHm"
cd ~/jet && npx vite build 2>&1 | grep -iE "error"; git add -A && git status --short && $G commit -qm "$1$T"; git push origin HEAD:main 2>&1 | tail -1
cp -r dist/. /tmp/pages/ && cd /tmp/pages && git add -A && $G commit -qm "Site build: $1$T"; git push 2>&1 | tail -1
P=/mnt/project-files/pixel-jet; cp ~/jet/dist/index.html $P/pixel-jet.html; tar czf /tmp/src.tgz -C ~/ --exclude=node_modules --exclude=dist jet && cp /tmp/src.tgz $P/pixel-jet-source.tar.gz
