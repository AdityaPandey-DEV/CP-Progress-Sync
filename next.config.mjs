/** @type {import('next').NextConfig} */
export default {
  // Static site: no server and no write APIs. Progress lives on the user's device.
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
};
