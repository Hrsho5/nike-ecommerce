
"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <main className="w-full bg-white text-black transition-colors duration-200 dark:bg-[#111111] dark:text-white">
      <Navbar />

      {/* Hero Section */}
      <section className="bg-black px-6 py-14 text-center text-white dark:bg-[#1c1c1c] md:py-16">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gray-400">
          We&apos;d Love to Hear From You
        </p>

        <h1 className="mt-4 text-5xl font-black uppercase md:text-7xl">
          Contact Us.
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-gray-300">
          Have a question or need assistance? Send us a message
          using the form below.
        </p>
      </section>

      {/* Contact Content */}
      <section className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-6 py-12 md:grid-cols-2 md:gap-12 md:px-12 md:py-14">
        <div>
          <h2 className="text-3xl font-black uppercase">
            Get In Touch
          </h2>

          <p className="mt-4 leading-7 text-gray-600 dark:text-gray-300">
            We value your feedback and questions. Complete the
            contact form and our demonstration website will
            acknowledge your submission.
          </p>

          <div className="mt-8 space-y-6">
            <div>
              <h3 className="font-bold">Customer Support</h3>
              <p className="mt-2 text-gray-500 dark:text-gray-400">
                Available through this demo contact form.
              </p>
            </div>

            <div>
              <h3 className="font-bold">Shopping Assistance</h3>
              <p className="mt-2 text-gray-500 dark:text-gray-400">
                Questions about products, bags and checkout.
              </p>
            </div>
          </div>
        </div>

        <div>
          {submitted ? (
            <div className="rounded-2xl bg-gray-100 p-8 text-center dark:bg-[#1c1c1c]">
              <h2 className="text-2xl font-bold">
                Message Submitted!
              </h2>

              <p className="mt-4 text-gray-600 dark:text-gray-300">
                Thank you for contacting us. This is a demo
                confirmation; your message has not been sent
                to a support team.
              </p>

              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-6 rounded-full bg-black px-7 py-3 font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Your Full Name"
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-5 py-4 text-black outline-none transition placeholder:text-gray-500 focus:border-black dark:border-gray-700 dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-400 dark:focus:border-white"
              />

              <input
                type="email"
                placeholder="Your Email Address"
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-5 py-4 text-black outline-none transition placeholder:text-gray-500 focus:border-black dark:border-gray-700 dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-400 dark:focus:border-white"
              />

              <input
                type="text"
                placeholder="Subject"
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-5 py-4 text-black outline-none transition placeholder:text-gray-500 dark:border-gray-700 dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-400 dark:focus:border-white"
              />

              <textarea
                placeholder="Write your message..."
                rows={5}
                required
                className="w-full resize-none rounded-lg border border-gray-300 bg-white px-5 py-4 text-black outline-none transition placeholder:text-gray-500 focus:border-black dark:border-gray-700 dark:bg-[#1c1c1c] dark:text-white dark:placeholder:text-gray-400 dark:focus:border-white"
              />

              <button
                type="submit"
                className="w-full rounded-full bg-black px-8 py-4 font-bold text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
              >
                Submit Message →
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
