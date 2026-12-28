# AniMapVerse social engine: one image that renders a video, gives it voice and subtitles and checks it.
# Build from the repository root (docs/SOCIAL_CLOUD.md):
#   docker build -f tools/social-engine/cloud/Dockerfile --build-arg SOURCE_COMMIT="$(git rev-parse HEAD)" -t social-media-worker .
# Pinned: base images by digest, Ubuntu packages by archive snapshot, npm by lock file, Python by hash, models by SHA-256.
# linux/amd64 only. No credential is ever needed or stored here.

FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e AS node

FROM ubuntu:24.04@sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09 AS base
ARG UBUNTU_SNAPSHOT=20261215T000000Z
ENV DEBIAN_FRONTEND=noninteractive
# ca-certificates first: the snapshot archive is served over HTTPS only.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
 && apt-get update --snapshot "$UBUNTU_SNAPSHOT" \
 && apt-get install -y --no-install-recommends --snapshot "$UBUNTU_SNAPSHOT" \
      ffmpeg=7:6.1.1-3ubuntu5 python3 tini \
      # Chrome Headless Shell
      libasound2t64 libatk-bridge2.0-0t64 libatk1.0-0t64 libcairo2 libcups2t64 libdbus-1-3 libgbm1 libnss3 \
      libpango-1.0-0 libxcomposite1 libxdamage1 libxfixes3 libxkbcommon0 libxrandr2 \
      # Fonts named by the labels drawn in the map files (everything else uses the bundled @fontsource files)
      fontconfig fonts-liberation fonts-noto-cjk fonts-jetbrains-mono \
 && rm -rf /var/lib/apt/lists/* /var/cache/apt/*
COPY --from=node /usr/local/bin/node /usr/local/bin/node

FROM base AS packages
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
WORKDIR /app
COPY package.json package-lock.json ./
# Chrome Headless Shell: the version chosen by the installed Remotion. The musl binaries can't run on Ubuntu.
RUN npm ci --no-audit --no-fund \
 && npx remotion browser ensure \
 && rm -rf node_modules/@remotion/compositor-linux-x64-musl node_modules/@rspack/binding-linux-x64-musl node_modules/.cache /root/.npm

FROM base AS voice
RUN apt-get update --snapshot "$UBUNTU_SNAPSHOT" && apt-get install -y --no-install-recommends --snapshot "$UBUNTU_SNAPSHOT" python3-venv
COPY tools/social-engine/media/voice/requirements.txt /tmp/requirements.txt
RUN python3 -m venv /opt/voice/venv \
 && /opt/voice/venv/bin/pip install --no-cache-dir --disable-pip-version-check --no-deps --require-hashes --only-binary :all: -r /tmp/requirements.txt
# Same URLs and SHA-256 as media/config.ts (a test compares them). The folder first: --chmod would apply to it too.
RUN mkdir /opt/voice/models
ADD --chmod=0644 --checksum=sha256:651ea8291843a92276a4a003581a215cb07d15e47dde6fcfb1b768f9a1682054 \
  https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped/resolve/dd4401a9add81ac692d20e240d22ec9dda82cc29/onnx/model.onnx \
  /opt/voice/models/kokoro-v1.0-timestamped.onnx
ADD --chmod=0644 --checksum=sha256:bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d \
  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin \
  /opt/voice/models/voices-v1.0.bin

FROM base AS worker
RUN useradd --uid 10001 --create-home --shell /usr/sbin/nologin worker && install -d -o worker -g worker /work
WORKDIR /app
COPY --from=voice /opt/voice /opt/voice
COPY --from=packages /app/node_modules ./node_modules
COPY package.json package-lock.json tsconfig*.json ./
COPY public ./public
COPY src ./src
COPY tools/social-engine ./tools/social-engine
ARG SOURCE_COMMIT=unknown
ENV NODE_ENV=production \
    TSX_TSCONFIG_PATH=/app/tools/social-engine/tsconfig.json \
    SOCIAL_IMAGE_COMMIT=$SOURCE_COMMIT \
    SOCIAL_CLOUD_WORK=/work \
    SOCIAL_MEDIA_MODEL_DIR=/opt/voice/models \
    SOCIAL_MEDIA_PYTHON=/opt/voice/venv/bin/python \
    SOCIAL_LOG_FORMAT=json
USER worker
# Downloads nothing: fails the build if FFmpeg, the model or the packages are not the expected ones, or the voice does not start.
RUN node --import tsx tools/social-engine/cli/media.ts setup
LABEL org.opencontainers.image.source="https://github.com/LucaSartorio/MindMapsAnime" org.opencontainers.image.revision="$SOURCE_COMMIT"
ENTRYPOINT ["tini", "--", "node", "--import", "tsx", "tools/social-engine/cli/cloud.ts"]
CMD ["run"]
