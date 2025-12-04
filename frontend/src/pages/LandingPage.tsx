import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Zap, Shield, Globe, Code } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export const LandingPage = () => {
  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative bg-white pt-20 pb-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-50 to-gray-100 z-0" />
        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-gray-900 mb-6">
                Build the Future of <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
                  Digital Banking
                </span>
              </h1>
              <p className="text-xl text-gray-600 mb-10 leading-relaxed">
                Access BRB's secure, high-performance APIs to integrate banking services into your applications. Start building in minutes.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <Button size="lg" className="group">
                  Start Building
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button variant="outline" size="lg">
                  View Documentation
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Build with BRB?</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Our platform provides everything you need to build secure, scalable financial applications.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Zap className="h-8 w-8 text-yellow-500" />}
              title="Lightning Fast"
              description="Low-latency APIs powered by Google Cloud's global infrastructure."
            />
            <FeatureCard
              icon={<Shield className="h-8 w-8 text-primary" />}
              title="Bank-Grade Security"
              description="Enterprise-grade security with OAuth2, mTLS, and granular access control."
            />
            <FeatureCard
              icon={<Globe className="h-8 w-8 text-secondary" />}
              title="Global Scale"
              description="Scale effortlessly from your first user to millions of transactions."
            />
          </div>
        </div>
      </section>

      {/* API Highlight Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center gap-12">
            <div className="flex-1">
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                Powerful API Products at Your Fingertips
              </h2>
              <p className="text-gray-600 mb-8 text-lg">
                Explore our comprehensive catalog of API Products, from simple payments to complex account management and lending services.
              </p>
              <ul className="space-y-4 mb-8">
                {[
                  'Payments & Transfers',
                  'Account Information',
                  'Identity & Verification',
                  'Cards Management'
                ].map((item) => (
                  <li key={item} className="flex items-center text-gray-700">
                    <div className="bg-primary/10 p-1 rounded-full mr-3">
                      <Code className="h-4 w-4 text-primary" />
                    </div>
                    {item}
                  </li>
                ))}
              </ul>
              <Button variant="secondary">Explore Catalog</Button>
            </div>
            <div className="flex-1 w-full">
              <Card className="p-6 bg-gray-900 text-gray-100 font-mono text-sm shadow-2xl transform rotate-1 hover:rotate-0 transition-transform duration-500">
                <div className="flex space-x-2 mb-4">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                </div>
                <div className="space-y-2">
                  <p className="text-purple-400">POST <span className="text-white">/v1/payments/initiate</span></p>
                  <p className="text-gray-500">Content-Type: application/json</p>
                  <p className="text-gray-500">Authorization: Bearer {'<token>'}</p>
                  <br />
                  <p>{'{'}</p>
                  <p className="pl-4">"amount": <span className="text-green-400">150.00</span>,</p>
                  <p className="pl-4">"currency": <span className="text-green-400">"BRL"</span>,</p>
                  <p className="pl-4">"recipient": <span className="text-blue-400">"brb-merchant"</span></p>
                  <p>{'}'}</p>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

const FeatureCard = ({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) => (
  <Card hoverEffect className="p-8 text-center">
    <div className="inline-flex items-center justify-center p-3 bg-gray-50 rounded-xl mb-6">
      {icon}
    </div>
    <h3 className="text-xl font-semibold text-gray-900 mb-3">{title}</h3>
    <p className="text-gray-600 leading-relaxed">{description}</p>
  </Card>
);
