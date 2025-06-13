import Link from "next/link";
import Image from "next/image";

// The lucide-react import has been temporarily removed to fix a local environment issue.
// import { CheckCircle, HardHat, Building, Wrench } from 'lucide-react';

export default function Home() {
  return (
    <div className="bg-gray-50 text-gray-800">
      {/* Hero Section */}
      <section 
        className="relative h-[60vh] md:h-[80vh] flex items-center justify-center text-white bg-cover bg-center"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1511818966892-d7d671e672a2?q=80&w=2071&auto=format&fit=crop')" }}
      >
        <div className="absolute inset-0 bg-black opacity-50"></div>
        <div className="relative z-10 text-center px-4">
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-tight mb-4">
            Building Your Vision, Creating Reality
          </h1>
          <p className="text-lg md:text-xl max-w-3xl mx-auto">
            From concept to completion, Kshitij Constructions delivers excellence in every project, ensuring quality, integrity, and innovation.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row sm:justify-center gap-4">
              <Link href="/contact" className="inline-block bg-blue-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-blue-700 transition duration-300 text-lg">
                Get a Quote
              </Link>
              <Link href="#services" className="inline-block bg-transparent border-2 border-white text-white font-bold py-3 px-8 rounded-lg hover:bg-white hover:text-gray-900 transition duration-300 text-lg">
                Our Services
              </Link>
            </div>
        </div>
      </section>

      {/* Services Section - Grid Layout */}
      <section id="services" className="py-20 bg-gray-50 scroll-mt-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold">Our Core Services</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto mt-4">We provide end-to-end solutions for all your construction needs, delivered with a commitment to quality and excellence.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            
            {/* Service Card 1: Residential */}
            <Link href="/contact?service=Residential+Construction" className="block">
              <div className="bg-gray-50 rounded-lg shadow-lg overflow-hidden group transform transition-transform duration-300 hover:-translate-y-2 h-full">
                <div className="relative h-56 w-full">
                  <Image src="https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=2070&auto=format&fit=crop" alt="Residential Construction" fill className="object-cover transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-bold mb-3">Residential Construction</h3>
                  <p className="text-gray-600 leading-relaxed">From custom-designed luxury homes to modern family residences, we bring your dream home to life with unparalleled quality.</p>
                </div>
              </div>
            </Link>

            {/* Service Card 2: Commercial */}
            <Link href="/contact?service=Commercial+Projects" className="block">
              <div className="bg-gray-50 rounded-lg shadow-lg overflow-hidden group transform transition-transform duration-300 hover:-translate-y-2 h-full">
                <div className="relative h-56 w-full">
                  <Image src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?q=80&w=2070&auto=format&fit=crop" alt="Commercial Projects" fill className="object-cover transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-bold mb-3">Commercial Projects</h3>
                  <p className="text-gray-600 leading-relaxed">We specialize in state-of-the-art commercial facilities, including office buildings, retail centers, and industrial properties.</p>
                </div>
              </div>
            </Link>

            {/* Service Card 3: Renovations */}
            <Link href="/contact?service=Renovations+%26+Remodeling" className="block">
              <div className="bg-gray-50 rounded-lg shadow-lg overflow-hidden group transform transition-transform duration-300 hover:-translate-y-2 h-full">
                <div className="relative h-56 w-full">
                  <Image src="https://images.unsplash.com/photo-1556912173-3bb406ef7e77?q=80&w=2070&auto=format&fit=crop" alt="Renovations & Remodeling" fill className="object-cover transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-bold mb-3">Renovations & Remodeling</h3>
                  <p className="text-gray-600 leading-relaxed">Breathe new life into your space. We combine innovative design with quality craftsmanship to transform your property.</p>
                </div>
              </div>
            </Link>

            {/* Service Card 4: Project Management */}
            <Link href="/contact?service=Project+Management" className="block">
              <div className="bg-gray-50 rounded-lg shadow-lg overflow-hidden group transform transition-transform duration-300 hover:-translate-y-2 h-full">
                <div className="relative h-56 w-full">
                  <Image src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=2132&auto=format&fit=crop" alt="Project Management" fill className="object-cover transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-bold mb-3">Project Management</h3>
                  <p className="text-gray-600 leading-relaxed">Our experts oversee every phase, ensuring your project is delivered on time, within budget, and to the highest standards.</p>
                </div>
              </div>
            </Link>

          </div>
        </div>
      </section>

      {/* Featured Projects Section - New UI */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">Featured Projects</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            
            {/* Project Card 1 */}
            <div className="group relative overflow-hidden rounded-lg shadow-xl transform transition-transform duration-500 hover:-translate-y-2">
              <Image src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=2070&auto=format&fit=crop" alt="Modern Architectural Villa" width={500} height={400} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
              <div className="absolute bottom-0 left-0 p-6">
                <h3 className="text-white text-2xl font-bold">Architectural Villa</h3>
                <p className="text-gray-300 text-sm mt-1">Mumbai, Maharashtra</p>
              </div>
            </div>

            {/* Project Card 2 */}
            <div className="group relative overflow-hidden rounded-lg shadow-xl transform transition-transform duration-500 hover:-translate-y-2">
              <Image src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070&auto=format&fit=crop" alt="Luxury Apartment Interior" width={500} height={400} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
              <div className="absolute bottom-0 left-0 p-6">
                <h3 className="text-white text-2xl font-bold">High-Rise Apartment</h3>
                <p className="text-gray-300 text-sm mt-1">Pune, Maharashtra</p>
              </div>
            </div>

            {/* Project Card 3 */}
            <div className="group relative overflow-hidden rounded-lg shadow-xl transform transition-transform duration-500 hover:-translate-y-2">
              <Image src="https://images.unsplash.com/photo-1560439514-4e9645039924?q=80&w=1974&auto=format&fit=crop" alt="Corporate Headquarters" width={500} height={400} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
              <div className="absolute bottom-0 left-0 p-6">
                <h3 className="text-white text-2xl font-bold">Corporate Headquarters</h3>
                <p className="text-gray-300 text-sm mt-1">Bengaluru, Karnataka</p>
              </div>
            </div>

          </div>
          <div className="text-center mt-12">
            <Link href="/portfolio" className="inline-block bg-transparent hover:bg-blue-600 text-blue-700 font-semibold hover:text-white py-3 px-8 border border-blue-600 hover:border-transparent rounded-lg transition duration-300">
              View All Projects
            </Link>
          </div>
        </div>
      </section>

      {/* Why Choose Us Section with Stats */}
      <div className="bg-white py-20">
        <div className="container mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold">Why Choose Kshitij Constructions?</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto mt-4">Our commitment to excellence and customer satisfaction sets us apart.</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div className="p-6 bg-gray-50 rounded-lg shadow-md transform transition-transform duration-300 hover:-translate-y-2">
              <h3 className="text-4xl font-bold text-blue-600">15+</h3>
              <p className="mt-2 text-gray-700 font-semibold">Years of Experience</p>
            </div>
            <div className="p-6 bg-gray-50 rounded-lg shadow-md transform transition-transform duration-300 hover:-translate-y-2">
              <h3 className="text-4xl font-bold text-blue-600">200+</h3>
              <p className="mt-2 text-gray-700 font-semibold">Projects Completed</p>
            </div>
            <div className="p-6 bg-gray-50 rounded-lg shadow-md transform transition-transform duration-300 hover:-translate-y-2">
              <h3 className="text-4xl font-bold text-blue-600">50+</h3>
              <p className="mt-2 text-gray-700 font-semibold">Expert Team Members</p>
            </div>
            <div className="p-6 bg-gray-50 rounded-lg shadow-md transform transition-transform duration-300 hover:-translate-y-2">
              <h3 className="text-4xl font-bold text-blue-600">100%</h3>
              <p className="mt-2 text-gray-700 font-semibold">Client Satisfaction</p>
            </div>
          </div>
        </div>
      </div>

      {/* Testimonials Section */}
      <div className="bg-gray-100 py-20">
        <div className="container mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold">What Our Clients Say</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto mt-4">Real stories from our satisfied partners and homeowners.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Testimonial 1 */}
            <div className="bg-white p-8 rounded-lg shadow-lg h-full flex flex-col">
              <p className="text-gray-600 italic mb-6 flex-grow">"Kshitij Constructions transformed our vision into a stunning reality. Their attention to detail and commitment to quality were evident in every phase of the project. We couldn't be happier with our new corporate headquarters."</p>
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mr-4">
                  <span className="text-xl font-bold text-blue-600">A</span>
                </div>
                <div>
                  <p className="font-bold text-gray-800">Anjali Sharma</p>
                  <p className="text-sm text-gray-500">CEO, Tech Innovators Inc.</p>
                </div>
              </div>
            </div>
            {/* Testimonial 2 */}
            <div className="bg-white p-8 rounded-lg shadow-lg h-full flex flex-col">
              <p className="text-gray-600 italic mb-6 flex-grow">"The renovation of our family home was a seamless experience thanks to their professional team. They respected our budget and timeline, delivering a beautiful space that our family will enjoy for years to come."</p>
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mr-4">
                  <span className="text-xl font-bold text-blue-600">R</span>
                </div>
                <div>
                  <p className="font-bold text-gray-800">Rahul Verma</p>
                  <p className="text-sm text-gray-500">Homeowner, Pune</p>
                </div>
              </div>
            </div>
            {/* Testimonial 3 */}
            <div className="bg-white p-8 rounded-lg shadow-lg h-full flex flex-col">
              <p className="text-gray-600 italic mb-6 flex-grow">"As a project manager, I've worked with many construction firms, but Kshitij Constructions stands out. Their proactive communication and problem-solving skills made the entire process incredibly efficient."</p>
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mr-4">
                  <span className="text-xl font-bold text-blue-600">S</span>
                </div>
                <div>
                  <p className="font-bold text-gray-800">Sameer Gupta</p>
                  <p className="text-sm text-gray-500">Lead Architect, Urban Designs</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
