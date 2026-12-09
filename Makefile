PORT ?= 8000
URL = http://localhost:$(PORT)

.PHONY: help serve open check
.DEFAULT_GOAL := help

help: ## コマンド一覧
	@grep -E '^[a-z]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "make %-8s %s\n", $$1, $$2}'

serve: ## ローカルサーバーを起動する（Ctrl+C で終了、PORT=8080 で変更）
	@echo "$(URL)"
	@python3 -m http.server $(PORT) --bind 127.0.0.1

open: ## サーバーを起動してブラウザで開く
	@(sleep 1 && open $(URL)) & $(MAKE) serve

check: ## data/ のJSONが読めるか確かめる
	@for f in data/*.json; do python3 -m json.tool "$$f" >/dev/null && echo "ok  $$f" || exit 1; done
