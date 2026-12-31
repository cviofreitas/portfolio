import PaymentsDesktop from '../assets/projects/PaymentsDesktop.jpg';
import PaymentsMobile from '../assets/projects/PaymentsMobile.jpg';
import SupportBotDesktop from '../assets/projects/SupportBotDesktop.jpg';
import SupportBotMobile from '../assets/projects/SupportBotMobile.jpg';
import SuccessDesktop from '../assets/projects/503SuccessDesktop.jpg';
import SuccessMobile from '../assets/projects/503SuccessMobile.jpg';
import PromaDesktop from '../assets/projects/PromaDesktop.jpg';
import PromaMobile from '../assets/projects/PromaMobile.jpg';
import BNGRhodeIslandDesktop from '../assets/projects/BNGRhodeIslandDesktop.jpg';
import BNGRhodeIslandMobile from '../assets/projects/BNGRhodeIslandMobile.jpg';
import ParkTerraceDesktop from '../assets/projects/ParkTerraceDesktop.jpg';
import ParkTerraceMobile from '../assets/projects/ParkTerraceMobile.jpg';
import ShoppingCartDesktop from '../assets/projects/ShoppingCartDesktop.jpg';
import ToDoAppDesktop from '../assets/projects/ToDoAppDesktop.jpg';
import Connect4Desktop from '../assets/projects/Connect4Desktop.jpg';
import JeopardyDesktop from '../assets/projects/JeopardyDesktop.jpg';
import MemeGeneratorDesktop from '../assets/projects/MemeGeneratorDesktop.jpg';
import TravelDesktop from '../assets/projects/TravelDesktop.jpg';

// Featured work: large rows with desktop and phone screenshots. Entries
// with `page` open an interactive case study on this site instead.
export const featured = [
  {
    title: 'Payments platform',
    subtitle: 'Backend architecture · 503 Success',
    description:
      'A stateless payment API I designed between the pharmacy portals and seven card processors. Card numbers never touch our servers, every result is signed, and failed refunds heal themselves. Explore it as a live, interactive diagram.',
    stack: ['PHP 8.3', 'Terraform', 'AWS', 'libsodium'],
    desktop: PaymentsDesktop,
    mobile: PaymentsMobile,
    page: '/work/payments',
  },
  {
    title: 'Support assistant',
    subtitle: 'AI support agent · 503 Success',
    description:
      'An AI assistant my team asks "how do I…" questions. Its knowledge base outgrew what a model can read at once, so I designed it to navigate a map and read only what it needs. Watch it route a question in 3D.',
    stack: ['TypeScript', 'Node.js', 'LLM tool use', 'CI-gated docs'],
    desktop: SupportBotDesktop,
    mobile: SupportBotMobile,
    page: '/work/support-bot',
  },
  {
    title: '503 Success',
    subtitle: 'Provider portal for compounding pharmacies',
    description:
      "The website for 503 Success, prescription-management software that brings prescriber ordering, pharmacy workflows, account pricing and billing together under each pharmacy's own brand.",
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
    desktop: SuccessDesktop,
    mobile: SuccessMobile,
    link: 'https://www.503success.com',
  },
  {
    title: 'Proma',
    subtitle: 'Invoicing & project management app',
    description:
      'A full invoicing workspace for creative studios: revenue and cash-flow dashboards, a drag-and-drop project pipeline, invoice editing with printable PDFs, client histories and exportable reports. Loaded with two years of realistic demo data.',
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'Zustand', 'Recharts'],
    desktop: PromaDesktop,
    mobile: PromaMobile,
    link: 'https://proma-project-manager.vercel.app/',
    code: 'https://github.com/cviofreitas/proma_project_manager',
  },
  {
    title: "Boys & Girls Club, Rhode Island",
    subtitle: 'Davey Award winning website',
    description:
      "Contributed to the frontend development for one of DAXKO's large enterprise clients. This project won a Davey Award for the category of Features-Website Redesign.",
    stack: ['WordPress', 'JavaScript', 'HTML', 'CSS'],
    desktop: BNGRhodeIslandDesktop,
    mobile: BNGRhodeIslandMobile,
    link: 'https://bgcnri.org/',
  },
  {
    title: 'Park Terrace Swim & Tennis',
    subtitle: 'Country club website',
    description:
      "Designed and built website for one of DAXKO's clients. Features a fully responsive design, and a custom CMS for easy content management.",
    stack: ['WordPress', 'JavaScript', 'HTML', 'CSS'],
    desktop: ParkTerraceDesktop,
    mobile: ParkTerraceMobile,
    link: 'https://ptswimtennis.com/',
  },
];

// Earlier experiments: a compact grid.
export const earlier = [
  {
    title: 'Shopping Cart',
    subtitle: 'React app',
    description: 'A simple shopping experience built to learn state management, props, reusable components and responsive design.',
    image: ShoppingCartDesktop,
    link: 'https://shopping-cart-react-redux-cf.vercel.app',
    code: 'https://github.com/cviofreitas/ShoppingCart_React_Redux',
  },
  {
    title: 'Reminders',
    subtitle: 'To-do app',
    description: 'My first project learning simple React Hooks and forms.',
    image: ToDoAppDesktop,
    link: 'https://to-do-app-six-neon.vercel.app/',
    code: 'https://github.com/cviofreitas/to_do_app',
  },
  {
    title: 'Connect4',
    subtitle: 'Browser game',
    description: 'Built as if it could ship to the app store, with a few CSS animations.',
    image: Connect4Desktop,
    link: 'https://connect-four-fun.vercel.app/',
    code: 'https://github.com/cviofreitas/connect_four',
  },
  {
    title: 'Jeopardy',
    subtitle: 'jQuery game',
    description: 'Built on a Jeopardy API, largely a jQuery project for DOM manipulation.',
    image: JeopardyDesktop,
    link: 'https://jeopardy-mu.vercel.app/',
    code: 'https://github.com/cviofreitas/jeopardy',
  },
  {
    title: 'Meme Generator',
    subtitle: 'First project',
    description: "My first attempt at coding anything, and I was already thinking about UI/UX.",
    image: MemeGeneratorDesktop,
    link: 'https://cviofreitas.github.io/meme-generator/',
    code: 'https://github.com/cviofreitas/meme-generator',
  },
  {
    title: 'Travel Website',
    subtitle: 'Flexbox exercise',
    description: 'A quick exercise in CSS flexbox and cohesive UI design.',
    image: TravelDesktop,
    link: 'https://codepen.io/cviofreitas/full/eYrGxqd',
    code: 'https://codepen.io/cviofreitas/pen/eYrGxqd',
    codeLabel: 'CodePen',
  },
];

export const skills = [
  'React',
  'TypeScript',
  'JavaScript',
  'Redux',
  'Node.js',
  'Python',
  'Vite',
  'Tailwind CSS',
  'Material UI',
  'HTML',
  'CSS',
  'jQuery',
  'WordPress',
];
