PORT ?= 8002
URL = http://localhost:$(PORT)

.PHONY: help serve restart open check encrypt
.DEFAULT_GOAL := help

help: ## コマンド一覧
	@grep -E '^[a-z]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "make %-8s %s\n", $$1, $$2}'

serve: ## ローカルサーバーを起動する（Ctrl+C で終了、PORT=8080 で変更）
	@python3 tools/serve.py $(PORT)

restart: ## 動いているサーバーを止めて、起動し直す
	@-pkill -f tools/serve.py; sleep 0.5
	@$(MAKE) serve

open: ## サーバーを起動してブラウザで開く
	@(sleep 1 && open $(URL)) & $(MAKE) serve

check: ## data/ のJSONが読めるか確かめる
	@for f in data/*.json; do python3 -m json.tool "$$f" >/dev/null && echo "ok  $$f" || exit 1; done

encrypt: ## private/log.json を暗号化して data/log.enc.json に書く（PW=パスワード）
	@node tools/encrypt-log.mjs
