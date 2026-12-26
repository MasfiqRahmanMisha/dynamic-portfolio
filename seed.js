// শুরুর content। Admin panel থেকে সবকিছু বদলানো যায়।
// "Sample:" লেখা Experience আর Achievement নমুনা — নিজের তথ্য দিয়ে বদলে নিন।
(function () {
  var gh = 'https://github.com/MasfiqRahmanMisha/';
  var pages = 'https://masfiqrahmanmisha.github.io/';
  var n = 0;
  function p(category, title, imageUrl, rest) {
    n++;
    var o = { id: 'seed-p' + n, category: category, title: title, imageUrl: imageUrl, summary: '', tools: '', codeUrl: '', link: '', linkLabel: '', createdAt: 1000 - n };
    if (n <= 4) o.pinned = true;
    for (var k in rest) o[k] = rest[k];
    return o;
  }
  window.SEED = {
    profile: {
      name: 'Masfiq Rahman Misha',
      title: 'Front-End Developer & Designer',
      intro: 'Blending thoughtful UI design with clean, responsive development to create websites that look great and perform flawlessly.',
      about: "I'm a passionate Front-End Developer & UI Designer focused on building clean, responsive, and user-friendly digital experiences. I enjoy turning ideas into modern interfaces with thoughtful design, smooth interaction, and clean code. My goal is to create websites that not only look visually appealing but also provide a seamless experience across all devices.",
      email: 'masfiquerahman007@gmail.com',
      location: 'Department Of Software Engineering, University of Frontier Technology, Bangladesh.',
      cvUrl: "Masfiq's CV.pdf",
      github: 'https://github.com/MasfiqRahmanMisha',
      facebook: 'https://facebook.com/MASFIQUE26',
      instagram: 'https://instagram.com/_voy__lage_',
      linkedin: 'https://linkedin.com/in/masfique-rahman',
      whatsapp: 'https://wa.me/8801939088977',
      x: 'https://x.com/MasfiqueRMisha'
    },
    projects: [
      p('full', 'Tic Tac Toe Android App', 'images/Tic Tac Toe Banner.png', { summary: 'A modern Tic Tac Toe Android application developed with Flutter. Play locally on a single device or connect two Android phones over Bluetooth or Wi-Fi for real-time multiplayer gameplay without an internet connection.', tools: 'Flutter, Dart, Android', codeUrl: gh + 'Tic-Tac-Toe-Flutter-', link: gh + 'Tic-Tac-Toe-Flutter-/releases/tag/v1.0.0', linkLabel: 'Download APK' }),
      p('full', 'Virtual Geometry Space', 'images/Virtual Geometry Space Banner.png', { summary: 'Virtual Geometry Space is an interactive digital workspace for geometry. It lets users draw, measure, and construct shapes using virtual instruments. Designed to make learning and practicing geometry simple, visual, and engaging.', tools: 'HTML, CSS, JavaScript, SVG', codeUrl: gh + 'Virtual-Geometry-Space', link: pages + 'Virtual-Geometry-Space/' }),
      p('frontend', 'Interactive Routine', '', { summary: 'A complete responsive e-routine website UI/UX design and frontend development.', tools: 'HTML5, CSS3, JavaScript', codeUrl: gh + 'Interactive_Routine', link: pages + 'Interactive_Routine/' }),
      p('frontend', 'Tic Tac Toe Game', '', { summary: 'A simple and fun Tic Tac Toe game built with HTML, CSS, and JavaScript.', tools: 'HTML5, CSS3, JavaScript', codeUrl: gh + 'TIC-TAC-TOE', link: 'https://project-w779n.vercel.app/' }),
      p('app', 'TastyBite Mockup', 'images/TastyBite Mockup.png', {}),
      p('app', 'Nirvoy Mockup', 'images/Nirvoy Mockup.png', {}),
      p('design', 'Player Flyer', 'images/Player Flyer.png', {}),
      p('design', 'PostCast X Masfiq', 'images/PostCast X Masfiq.png', {}),
      p('design', 'UFTB SE X Masfiq', 'images/UFTB SE X Masfiq.png', {})
    ],
    experience: [
      { id: 'seed-e1', role: 'Sample: Front-End Developer', org: 'Your company or client', period: '2025 - Present', description: 'Describe what you built, which tools you used and what changed because of your work.', createdAt: 1002 },
      { id: 'seed-e2', role: 'Sample: UI Designer (Freelance)', org: 'Self-employed', period: '2024 - 2025', description: 'Designed app and website screens in Figma and handed them over as responsive pages.', createdAt: 1001 }
    ],
    achievements: [
      { id: 'seed-a1', title: 'Sample: Hackathon finalist', issuer: 'Event or organisation name', date: '2026', description: 'Write one sentence on what you built or won.', createdAt: 1002 },
      { id: 'seed-a2', title: 'Sample: Certificate in Web Development', issuer: 'Course provider', date: '2025', description: 'Write what the certificate covers.', createdAt: 1001 }
    ]
  };
})();
