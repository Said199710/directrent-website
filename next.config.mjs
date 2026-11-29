const nextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
};

if (process.env.CF_PAGES_BRANCH === "staging/admin-refresh") {
  nextConfig.env = {
    NEXT_PUBLIC_API_URL: "https://directrent-backend-staging.onrender.com",
  };
}

export default nextConfig;
