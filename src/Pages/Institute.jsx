import React from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import InstituteCol from "../components/Institute";

const Institute = () => {
  return (
    <>
      <Header />
      <main>
        <div className="border-b border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
              International Bodies
            </h1>
            <p className="mt-3 max-w-2xl text-base text-gray-600">
              Browse our institutes and select one to read more about it.
            </p>
          </div>
        </div>
        <InstituteCol />
      </main>
      <Footer />
    </>
  );
};

export default Institute;
