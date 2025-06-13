import Image from "next/image";

export default function AboutPage() {
  return (
    <div className="bg-white py-12">
      <div className="container mx-auto px-6">
        <h1 className="text-4xl font-bold text-center text-gray-800 mb-8">About Kshitij Constructions</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">Our Mission</h2>
            <p className="text-gray-600 mb-4 leading-relaxed">
              Our mission is to deliver high-quality, cost-effective projects on schedule by employing and supporting motivated, flexible, and focused teams. We value the importance of our relationships and will continue to remain fair and true in our dealings with all employees, clients, vendors, and partners.
            </p>
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">Our Vision</h2>
            <p className="text-gray-600 leading-relaxed">
              To be the preeminent provider of superior construction services by consistently improving the quality of our product; to add value for clients through innovation, foresight, integrity, and aggressive performance; and to serve with character and purpose that brings honor to God.
            </p>
          </div>
          <div className="relative h-96 rounded-lg shadow-xl overflow-hidden">
            <Image 
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=2070&auto=format&fit=crop" 
              alt="Our Team at Kshitij Constructions" 
              fill
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
