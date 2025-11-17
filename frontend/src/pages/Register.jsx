import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../utils/services/AuthService"; 

const Register = () => {
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== passwordConfirmation) {
      setError("Password dan konfirmasi password tidak sama!");
      return;
    }

    try {
      await register(nama, email, password, passwordConfirmation);
      setSuccess("Akun berhasil dibuat! Silakan login.");
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      if (err.response && err.response.data) {
        setError(err.response.data.message || "Terjadi kesalahan, coba lagi.");
      } else {
        setError("Terjadi kesalahan, coba lagi.");
      }
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-950">
      <div className="w-full max-w-lg p-6 shadow-lg bg-gray-950 rounded-2xl">
        <h2 className="mb-6 text-2xl font-semibold text-center text-white">
          Buat Akun Baru
        </h2>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && <p className="text-red-500">{error}</p>}
          {success && <p className="text-green-500">{success}</p>}

          <div>
            <label className="block mb-1 text-white">Nama Lengkap</label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="w-full p-2 text-white placeholder-gray-400 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="nama lengkap kamu"
              required
            />
          </div>

          <div>
            <label className="block mb-1 text-white">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-2 text-white placeholder-gray-400 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="masukkan email kamu"
              required
            />
          </div>

          <div>
            <label className="block mb-1 text-white">Kata Sandi</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-2 text-white placeholder-gray-400 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
              required
            />
          </div>

          <div>
            <label className="block mb-1 text-white">Konfirmasi Kata Sandi</label>
            <input
              type="password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              className="w-full p-2 text-white placeholder-gray-400 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-2 text-white transition bg-blue-600 rounded-lg cursor-pointer hover:bg-blue-700"
          >
            Daftar
          </button>
        </form>

        <div className="my-4 text-center text-gray-500">atau</div>

        <button
          type="button"
          className="flex items-center justify-center w-full gap-2 py-2 transition border border-gray-300 rounded-lg hover:bg-gray-100"
        >
          <img
            src="https://www.svgrepo.com/show/355037/google.svg"
            alt="Google"
            className="w-5 h-5"
          />
          Lanjutkan dengan Google
        </button>

        <p className="mt-6 text-sm text-center text-white">
          Sudah punya akun?{" "}
          <Link
            to="/login"
            className="font-semibold text-blue-600 hover:underline"
          >
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
