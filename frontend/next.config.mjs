/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: true,
  env:{
    GEMINI_API_KEY:'AIzaSyDJaLClp4cKR4eKUH-GVmgBOV5QtGL9o6Y',
    NEXT_PUBLIC_API_URL:'http://localhost:5000'
  }
};

export default nextConfig;
