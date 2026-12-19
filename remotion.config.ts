import { Config } from "@remotion/cli/config";

// Terverifikasi dari remotion.dev/docs/three & template-three:
// Three.js tidak merender dengan renderer OpenGL default — gunakan `angle`.
// Untuk lingkungan headless CPU-only tanpa GPU, jalankan perintah render dengan
// `--gl=swiftshader` untuk menimpa setelan ini.
Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
