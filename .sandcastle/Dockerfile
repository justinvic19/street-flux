FROM node:24.19.0-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl git procps && \
    curl -fsSL https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -o /tmp/chrome.deb && \
    apt-get install -y --no-install-recommends /tmp/chrome.deb && \
    rm /tmp/chrome.deb && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL https://github.com/cli/cli/releases/download/v2.105.0/gh_2.105.0_linux_amd64.tar.gz -o /tmp/gh.tar.gz && \
    tar -xzf /tmp/gh.tar.gz -C /tmp && \
    install /tmp/gh_2.105.0_linux_amd64/bin/gh /usr/local/bin/gh && rm -rf /tmp/gh_2.105.0_linux_amd64 /tmp/gh.tar.gz
RUN npm install -g @openai/codex@0.172.0 @anthropic-ai/claude-code@2.1.346
RUN usermod -l agent -d /home/agent -m node && groupmod -n agent node
ENV HOME=/home/agent
USER agent
RUN codex --no-daemon plugin marketplace add mattpocock/skills && \
    codex --no-daemon plugin add mattpocock-skills@mattpocock
RUN claude plugin install mattpocock-skills@claude-plugins-official -y
WORKDIR /workspace
CMD ["sleep", "infinity"]
