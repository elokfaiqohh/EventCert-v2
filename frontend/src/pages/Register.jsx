import React from "react";
import { Link } from "react-router-dom";

const Register = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white shadow-lg rounded-2xl p-8 w-full max-w-md">
        <h2 className="text-2xl font-semibold text-center text-gray-800 mb-6">
          Buat Akun Baru
        </h2>

        <form className="space-y-4">
          <div>
            <label className="block text-gray-600 mb-1">Nama Lengkap</label>
            <input
              type="text"
              className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none placeholder-gray-400"
              placeholder="nama lengkap kamu"
            />
          </div>

          <div>
            <label className="block text-gray-600 mb-1">Email</label>
            <input
              type="email"
              className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none placeholder-gray-400"
              placeholder="masukkan email kamu"
            />
          </div>

          <div>
            <label className="block text-gray-600 mb-1">Kata Sandi</label>
            <input
              type="password"
              className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none placeholder-gray-400"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Daftar
          </button>
        </form>

        <div className="my-4 text-center text-gray-500">atau</div>

        <button
          type="button"
          className="w-full border border-gray-300 py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-gray-100 transition"
        >
          <img
            src="https://www.svgrepo.com/show/355037/google.svg"
            alt="Google"
            className="w-5 h-5"
          />
          Lanjutkan dengan Google
        </button>

        <p className="text-center text-gray-600 text-sm mt-6">
          Sudah punya akun?{" "}
          <Link
            to="/login"
            className="text-blue-600 font-semibold hover:underline"
          >
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
