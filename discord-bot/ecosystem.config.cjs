module.exports = {
  apps: [
    {
      name: "deathlog-discord-bot",
      script: "src/index.js",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "300M",
      exp_backoff_restart_delay: 2000,
      env: {
        NODE_ENV: "production",
        HEALTH_PORT: 3100,
      },
    },
  ],
};
