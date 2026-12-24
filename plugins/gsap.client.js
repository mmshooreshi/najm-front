import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';
import { SplitText } from 'gsap/SplitText';

export default defineNuxtPlugin(() => {
  if (import.meta.client) {
    gsap.registerPlugin(
      ScrollTrigger,
      CustomEase,
      SplitText
    );
    // Prevent mobile URL bar show/hide resize events from triggering mid-scroll ScrollTrigger jumps
    ScrollTrigger.config({
      ignoreMobileResize: true
    });
  }

  return {
    provide: {
      gsap,
      ScrollTrigger,
      SplitText,
      CustomEase
    },
  };
});
