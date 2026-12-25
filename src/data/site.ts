export const site = {
  name: "Prakyat Shetty",
  url: "https://prakyats.me",
  description:
    "Full-stack developer in Bangalore. A journey through what I’ve built, from a company’s operations platform to live bus tracking.",
  email: "shettyprakyat15@gmail.com",
  linkedin: "https://linkedin.com/in/prakyatshetty",
  github: "https://github.com/prakyats",
  resume: "https://drive.google.com/file/d/1sVaHTtBRtKNGmlivaACbb4m0CN54uQSe/view?usp=drive_link",
};

/** Where the contact form posts to. Without it, the form is not shown. */
export const contactEndpoint: string | undefined = import.meta.env?.VITE_CONTACT_ENDPOINT;
