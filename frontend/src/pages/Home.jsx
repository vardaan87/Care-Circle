import HeroSection from "../components/HeroSection";
import FeaturedCauses from "../components/FeaturedCauses";
import HomeIntro from "../components/HomeIntro";
import ImpactCallout from "../components/ImpactCallout";

const Home = () => (
  <main className="navbar-font text-[#243b36]">
    <HeroSection />
    <HomeIntro />
    <FeaturedCauses />
    <ImpactCallout />
  </main>
);

export default Home;
