/* A made-up quick-commerce shop used in the RAG lessons: its handbook and its sales table. */
window.SHOP={book:[
['Delivery time','We aim to deliver in 10 to 20 minutes. If an order takes more than 45 minutes, the customer gets a ₹50 coupon. Rain and festivals can add up to 15 minutes, and the app must show the new time.'],
['Delivery fee','Delivery is free for orders above ₹199. Below that we charge ₹25. After 11 pm a night fee of ₹20 is added to every order.'],
['Refunds','A refund goes back to the same card or UPI account within 3 to 5 working days. Refunds to the store wallet arrive at once. Report the problem within 24 hours of delivery.'],
['Damaged or missing items','Take a photo and report it in the app. Damaged fruit, milk and eggs are refunded in full without a return. For items above ₹500, a rider collects the damaged item first.'],
['Cancelling an order','You can cancel free of charge until the order is packed. After packing, a fee of ₹30 applies. An order that has left the store cannot be cancelled.'],
['Returns','Unopened packets can be returned within 48 hours. Fresh food, ice cream, medicine and innerwear cannot be returned.'],
['Gold membership','Gold costs ₹99 for 3 months. Members get free delivery on every order and 5% off fruit and vegetables. Gold does not remove the night fee.'],
['Payment','We accept UPI, cards, the store wallet and cash. Cash is accepted up to ₹2,000. If a payment fails but money leaves the account, the bank returns it within 7 days.'],
['Age limits','Riders check age before handing over cigarettes. Nobody under 18 can buy them. We do not sell alcohol.'],
['Rider safety','Riders are never fined for a late order. In heavy rain a store manager can stop deliveries. Every rider has accident cover of ₹10 lakh.']],
rows:[]};
(()=>{let s=7;const r=n=>(s=(s*16807)%2147483647)%n,C=['Chennai','Bengaluru','Mumbai','Delhi'],I=[['Milk 1 L','Dairy',68],['Curd 400 g','Dairy',42],['Bananas 6','Fruit',48],['Apples 1 kg','Fruit',210],['Bread','Bakery',50],['Eggs 12','Dairy',96],['Potato chips','Snacks',30],['Dark chocolate','Snacks',120],['Tomatoes 1 kg','Vegetables',44],['Onions 1 kg','Vegetables',38]];for(let i=0;i<80;i++){const p=I[r(10)];SHOP.rows.push({id:1001+i,city:C[r(4)],category:p[1],product:p[0],qty:1+r(4),price:p[2],day:['Fri','Sat','Sun'][r(3)],minutes:9+r(22)+(r(9)===0?25:0)})}})();
