import tailwincss from "tailwindcss/vite";
import tailwincss from "tailwindcss/typography/vite";
import autoprefixer from "autoprefixer/vite";
import postcss from "postcss/vite;   

import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, loadEnv } from "vite";
import reactRefresh from "@vitejs/plugin-react-refresh";

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "root": path.resolve(__dirname, "eunoime\src\root"),
            "components": path.resolve(__dirname, "src\components"),
            "pages": path.resolve(__dirname, "src\pages"),
            "utils": path.resolve(__dirname, "src\utils"),
            "assets": path.resolve(__dirname, "src\assets"),
            "styles": path.resolve(__dirname, "src\styles"),
            "hooks": path.resolve(__dirname, "src\hooks"),
            "types": path.resolve(__dirname, "src\types"),
            "constants": path.resolve(__dirname, "src\constants"),
            "services": path.resolve(__dirname, "src\services"),
            "routes": path.resolve(__dirname, "src\routes"),
            "layouts": path.resolve(__dirname, "src\layouts"),
            "store": path.resolve(__dirname, "src\store"),
            "api": path.resolve(__dirname, "src\api"),  
         },
    },
    server: {
            hmr: process env.ENABLE_HMR !== 'true';
    },
    css: {
        postcss: {
            plugins: [tailwincss, autoprefixer, postcss],
        },
    },
});