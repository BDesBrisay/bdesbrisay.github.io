/**
 * PROFILE.js contains my bio
 * @typedef {Object} Profile
 * @property {string} name
 * @property {string} title
 * @property {string} location
 * @property {string} bio
 * @property {string} picture
 * @property {string} github
 * @property {string} linkedin
 * @property {string} contactUrl
 */
const PROFILE = {
  name: 'Bryce DesBrisay',
  title: 'Full Stack Developer & Designer',
  location: 'Remote, based in the bay areax',
  bio: 'I am a software engineer with a passion for creating and learning. I have experience in web development, mobile development, and machine learning. I am always looking for new opportunities to learn and grow.',
  picture: './images/bryceProfile5.png',
  github: '',
  linkedin: '',
  contactUrl: ''
}

const PROFILE_V2 = {
  id: 'profile',
  image: './images/bryceProfile.jpg',
  title: 'Bryce DesBrisay',
  position: 'Full Stack Developer & Designer',
  location: 'Remote, based in the SF Bay Area',
  description: 'I am a software engineer with a passion for creating and learning. I have experience in web development, mobile development, and machine learning. I am always looking for new opportunities to learn and grow.',
  colors: {
    background: '#6090c9',
    primary: '#847aa0'
  },
  links: [
    {
      link: '',
      label: 'GitHub'
    },
    {
      link: '',
      label: 'LinkedIn'
    },
    {
      link: '',
      label: 'Contact'
    }
  ]
}

/**
 * The same bio the Starship homepage shows. gallery.html reads it from here;
 * index.html still carries its own inline copy, so change both together.
 */
const PROFILE_V3 = {
  id: 'profile',
  title: 'Bryce DesBrisay',
  position: 'Full-stack developer & designer',
  dates: 'Remote · San Francisco Bay Area',
  image: './images/bryceProfile5.png',
  experienceStartYear: 2016,
  learningStartYear: 2011,
  // {learning} and {experience} are replaced with the number of years so far.
  description:
    'I started coding in fifth grade, about {learning} years ago, and have spent the last {experience} building software professionally. ' +
    'I specialize in building startups from the ground up, handling everything from ' +
    '<b>graphic and product design</b> to <b>full-stack web and mobile development</b>.',
  links: [
    { label: 'Boring Resume', link: './simple.html' },
    { label: 'GitHub', link: 'https://github.com/BDesBrisay' },
    { label: 'LinkedIn', link: 'https://www.linkedin.com/in/bryce-desbrisay-b36818108/' },
    {
      label: 'Contact me',
      link: 'https://docs.google.com/forms/d/e/1FAIpQLSd4W-KoHfJJ1VwsNyBj380TZw-xtKdOA7IvnRpelT2bkZcOVg/viewform?usp=sf_link'
    }
  ]
}
