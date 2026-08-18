import { motion, Variants } from "framer-motion";
import SectionWrapper from "./SectionWrapper";

interface SkillGroup {
  label: string;
  color: string;
  textColor: string;
  items?: string[];
  sections?: { name: string; items: string[] }[];
  isPrimary?: boolean;
}

const SKILLS: SkillGroup[] = [
  { 
    label: "Languages", 
    items: ["C++", "Java", "JavaScript"], 
    color: "bg-bauhaus-red", 
    textColor: "text-white" 
  },
  { 
    label: "Databases", 
    items: ["MySQL", "PostgreSQL", "MongoDB"], 
    color: "bg-bauhaus-yellow", 
    textColor: "text-black" 
  },
  { 
    label: "Development", 
    items: ["React", "Node.js", "Express.js", "Prisma ORM"], 
    color: "bg-bauhaus-blue", 
    textColor: "text-white",
    isPrimary: true
  },
  { 
    label: "Core & Tools", 
    sections: [
      { name: "Core", items: ["DSA", "OOP", "DBMS", "REST APIs", "JWT Auth"] },
      { name: "Tools", items: ["Git", "GitHub", "Docker", "Postman", "Vercel"] }
    ], 
    color: "bg-white", 
    textColor: "text-black" 
  },
];

const STATS = [
  { value: "4",    label: "Projects Built" },
  { value: "10+",  label: "Technologies" },
  { value: "2027", label: "Graduating" },
];

const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};
const item: Variants = {
  hidden:   { opacity: 0, y: 20 },
  visible:  { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
};

const About = () => {
  return (
    <SectionWrapper id="about" className="bg-[#EAEAEA] py-24 border-b-4 border-black">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          variants={container}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start"
        >
          {/* Left Column */}
          <div>
            <motion.span variants={item} className="section-label">About Me</motion.span>
            <motion.h2 variants={item} className="text-display-large mb-10">
              SYSTEMS OVER<br />
              <span className="italic text-bauhaus-red">INTERFACES.</span>
            </motion.h2>

            <motion.div variants={item} className="space-y-4 mb-10">
              <p className="font-display font-bold text-xl leading-snug">
                Computer Science student at DSCE, Bangalore — graduating 2027.
              </p>
              <p className="text-base leading-relaxed text-black/65">
                I enjoy building practical web applications and exploring different areas of software development 
                through projects and real-world work.
              </p>
            </motion.div>

            {/* Stats */}
            <motion.div variants={item} className="grid grid-cols-3 border-4 border-black bg-white shadow-hard-md">
              {STATS.map((s, i) => (
                <div
                  key={s.label}
                  className={`p-2 md:p-6 ${i !== STATS.length - 1 ? "border-r-4 border-black" : ""}`}
                >
                  <p className="font-display font-black text-2xl md:text-5xl mb-1">{s.value}</p>
                  <p className="font-display font-bold text-[10px] uppercase tracking-widest opacity-50 leading-tight">{s.label}</p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right Column — Skill Matrix */}
          <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {SKILLS.map((group) => {
              const isPrimary = !!group.isPrimary;
              return (
                <motion.div
                  key={group.label}
                  whileHover={{ y: -6, x: -6 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className={`border-[3px] sm:border-4 border-black p-4 sm:p-6 md:p-8 shadow-hard-sm hover:shadow-hard-lg transition-all duration-200 ${group.color} ${group.textColor} cursor-default flex flex-col justify-between h-full`}
                >
                  <div>
                    <div className="flex justify-between items-center sm:items-start mb-4 sm:mb-6">
                      <h3 className="font-display font-black text-base sm:text-xl uppercase tracking-tighter flex items-center gap-2">
                        {group.label}
                      </h3>
                      <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 border-2 border-current rounded-full opacity-60" />
                    </div>

                    {group.sections ? (
                      /* Core & Tools divided columns */
                      <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
                        {group.sections.map((sec) => (
                          <div key={sec.name} className="flex flex-col">
                            <h4 className="font-display font-black text-[10px] sm:text-xs uppercase tracking-wider opacity-50 mb-3 border-b border-current/25 pb-1">
                              {sec.name}
                            </h4>
                            <ul className="space-y-3 sm:space-y-3.5">
                              {sec.items.map((skill) => (
                                <motion.li
                                  key={skill}
                                  whileHover={{ x: 4 }}
                                  className="font-display font-bold text-[10px] sm:text-xs flex items-center leading-tight whitespace-nowrap"
                                >
                                  <span className="text-[10px] sm:text-xs opacity-65 mr-1.5 select-none">▪</span>
                                  {skill}
                                </motion.li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    ) : (
                      /* Standard single column list */
                      <ul className={`space-y-3 ${isPrimary ? "sm:space-y-4" : "sm:space-y-3.5"}`}>
                        {group.items?.map((skill) => (
                          <motion.li
                            key={skill}
                            whileHover={{ x: 4 }}
                            className={`font-display font-bold flex items-center leading-none
                              ${isPrimary ? "text-[11px] sm:text-[15.5px]" : "text-[10px] sm:text-[14px]"}`}
                          >
                            <span className="text-[10px] sm:text-[12px] opacity-65 mr-2 select-none">▪</span>
                            {skill}
                          </motion.li>
                        ))}
                      </ul>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </motion.div>
      </div>
    </SectionWrapper>
  );
};

export default About;
